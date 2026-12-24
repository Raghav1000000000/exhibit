import "server-only";
import { createHash } from "crypto";
import { promises as fs } from "fs";
import path from "path";
import type { Pool, PoolClient } from "pg";

/* One JSON document per key.
   With DATABASE_URL set, documents live in Postgres (table docs). Without it, they are files in .data/docs,
   which is fine on one computer but is lost on hosts that do not keep files. `npm run db:setup` creates the
   tables and copies the files across. */

export interface Doc<T = unknown> { key: string; v: T; created: number; updated: number }
const G = globalThis as unknown as { exQ?: Map<string, Promise<unknown>>; exH?: Promise<unknown>; exPool?: Pool; exReady?: Promise<void> };
export const usingPostgres = () => !!process.env.DATABASE_URL;

/* ---------------- Postgres ---------------- */
export const SCHEMA = `
create table if not exists docs (key text primary key, v jsonb not null, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index if not exists docs_key_prefix on docs (key text_pattern_ops);
create table if not exists users (id text primary key, email text not null unique, name text not null default '', hash text not null, created timestamptz not null default now());
`;
export async function pool(): Promise<Pool> {
  if (!G.exPool) {
    const { Pool } = await import("pg");
    const url = process.env.DATABASE_URL!;
    const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url) || /sslmode=disable/.test(url);
    G.exPool = new Pool({ connectionString: url, max: Number(process.env.DATABASE_POOL ?? 5), ssl: local ? undefined : { rejectUnauthorized: false } });
  }
  G.exReady ??= G.exPool.query(SCHEMA).then(() => undefined).catch((e) => { G.exReady = undefined; throw e; });
  await G.exReady; return G.exPool;
}
/* Runs fn inside a transaction holding a lock on `name`, so other servers wait for it. */
async function locked<T>(name: string, fn: (c: PoolClient) => Promise<T>): Promise<T> {
  const c = await (await pool()).connect();
  try { await c.query("begin"); await c.query("set local lock_timeout = '10s'"); await c.query("select pg_advisory_xact_lock(hashtextextended($1, 0))", [name]); const r = await fn(c); await c.query("commit"); return r; }
  catch (e) { await c.query("rollback").catch(() => {}); throw e; }
  finally { c.release(); }
}

/* ---------------- Files ---------------- */
const DIR = path.join(process.cwd(), ".data", "docs");
const file = (k: string) => path.join(DIR, createHash("sha256").update(k).digest("hex") + ".json");
const queues = (G.exQ ??= new Map<string, Promise<unknown>>());
async function readFile<T>(key: string): Promise<T | null> { try { return JSON.parse(await fs.readFile(file(key), "utf8")).v as T; } catch (e) { if ((e as NodeJS.ErrnoException).code === "ENOENT") return null; throw e; } }
async function writeFile(key: string, v: unknown) { await fs.mkdir(DIR, { recursive: true }); const f = file(key); await fs.writeFile(f + ".tmp", JSON.stringify({ key, v })); await fs.rename(f + ".tmp", f); }

/* ---------------- The interface the app uses ---------------- */
export async function getDoc<T>(key: string): Promise<T | null> {
  if (!usingPostgres()) return readFile<T>(key);
  const r = await (await pool()).query("select v from docs where key = $1", [key]); return r.rows.length ? (r.rows[0].v as T) : null;
}
export const setDoc = (key: string, v: unknown) => updateDoc(key, () => v);
/* Reads, changes and writes one document with nothing else in between. Throw inside fn to leave it unchanged. */
export function updateDoc<T>(key: string, fn: (old: T | null) => T): Promise<T> {
  if (usingPostgres()) return locked(`doc:${key}`, async (c) => {
    const r = await c.query("select v from docs where key = $1", [key]); const v = fn(r.rows.length ? (r.rows[0].v as T) : null);
    await c.query("insert into docs (key, v) values ($1, $2) on conflict (key) do update set v = excluded.v, updated_at = now()", [key, JSON.stringify(v)]); return v;
  });
  const job = (queues.get(key) ?? Promise.resolve()).then(async () => { const v = fn(await readFile<T>(key)); await writeFile(key, v); return v; });
  const q = job.catch(() => {}); queues.set(key, q); q.then(() => { if (queues.get(key) === q) queues.delete(key); }); return job;
}
export async function deleteDoc(key: string): Promise<void> {
  if (usingPostgres()) { await (await pool()).query("delete from docs where key = $1", [key]); return; }
  await fs.rm(file(key), { force: true });
}
/* Every document, for the admin overview. Fine for thousands of accounts; use summary tables beyond that. */
export async function allDocs(): Promise<Doc[]> {
  if (usingPostgres()) { const r = await (await pool()).query("select key, v, extract(epoch from created_at) * 1000 as c, extract(epoch from updated_at) * 1000 as u from docs"); return r.rows.map((x) => ({ key: x.key, v: x.v, created: Number(x.c), updated: Number(x.u) })); }
  let names: string[] = []; try { names = (await fs.readdir(DIR)).filter((n) => n.endsWith(".json")); } catch { return []; }
  const out: Doc[] = []; for (const n of names) { try { const f = path.join(DIR, n); const [t, s] = await Promise.all([fs.readFile(f, "utf8"), fs.stat(f)]); const j = JSON.parse(t); out.push({ key: j.key, v: j.v, created: s.birthtimeMs || s.mtimeMs, updated: s.mtimeMs }); } catch { /* a file being written */ } }
  return out;
}
export function handleFor(uid: string, name: string): Promise<string> {
  const base = name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 32) || "maker";
  const make = async (get: (k: string) => Promise<unknown>, set: (k: string, v: string) => Promise<unknown>) => {
    const own = await get(`handle-of:${uid}`); if (typeof own === "string") return own;
    let h = base, n = 2; while (h === "join" || (await get(`handle:${h}`))) h = `${base}-${n++}`;
    await set(`handle:${h}`, uid); await set(`handle-of:${uid}`, h); return h;
  };
  /* In Postgres everything runs on the connection that holds the lock: asking the pool for another one while
     holding it can leave every connection waiting on this lock. */
  if (usingPostgres()) return locked("handles", (c) => make(
    async (k) => (await c.query("select v from docs where key = $1", [k])).rows[0]?.v ?? null,
    (k, v) => c.query("insert into docs (key, v) values ($1, $2) on conflict (key) do update set v = excluded.v, updated_at = now()", [k, JSON.stringify(v)])));
  const job = (G.exH ?? Promise.resolve()).then(() => make(getDoc, setDoc)); G.exH = job.catch(() => {}); return job;
}
