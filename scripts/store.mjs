/* Storage for the command-line scripts: the same documents and accounts as lib/db.ts and lib/users.ts.
   Uses Postgres when DATABASE_URL is set (in the environment or .env.local), otherwise the files in .data. */
import { createHash } from "crypto";
import { promises as fs, readFileSync } from "fs";
import path from "path";

const ROOT = path.join(process.cwd(), ".data"), DOCS = path.join(ROOT, "docs"), USERS = path.join(ROOT, "users.json");
export const SCHEMA = `
create table if not exists docs (key text primary key, v jsonb not null, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index if not exists docs_key_prefix on docs (key text_pattern_ops);
create table if not exists users (id text primary key, email text not null unique, name text not null default '', hash text not null, created timestamptz not null default now());
`;
/* Reads one setting from .env.local without printing anything. */
export function setting(name) {
  if (process.env[name]) return process.env[name];
  try { const m = readFileSync(path.join(process.cwd(), ".env.local"), "utf8").match(new RegExp(`^${name}=(.*)$`, "m")); return m ? m[1].trim().replace(/^["']|["']$/g, "") : ""; } catch { return ""; }
}
const URL_ = setting("DATABASE_URL");
export const usingPostgres = !!URL_;
let pool = null;
export async function db() {
  if (!usingPostgres) return null;
  if (!pool) { const { default: pg } = await import("pg"); const local = /@(localhost|127\.0\.0\.1)[:/]/.test(URL_) || /sslmode=disable/.test(URL_); pool = new pg.Pool({ connectionString: URL_, max: 3, ssl: local ? undefined : { rejectUnauthorized: false } }); await pool.query(SCHEMA); }
  return pool;
}
export async function close() { if (pool) await pool.end(); pool = null; }

const file = (k) => path.join(DOCS, createHash("sha256").update(k).digest("hex") + ".json");
export async function get(k) { const p = await db(); if (p) { const r = await p.query("select v from docs where key = $1", [k]); return r.rows[0]?.v ?? null; } try { return JSON.parse(await fs.readFile(file(k), "utf8")).v; } catch { return null; } }
export async function put(k, v) { const p = await db(); if (p) { await p.query("insert into docs (key, v) values ($1, $2) on conflict (key) do update set v = excluded.v, updated_at = now()", [k, JSON.stringify(v)]); return; } await fs.mkdir(DOCS, { recursive: true }); await fs.writeFile(file(k) + ".tmp", JSON.stringify({ key: k, v })); await fs.rename(file(k) + ".tmp", file(k)); }
export async function drop(k) { const p = await db(); if (p) { await p.query("delete from docs where key = $1", [k]); return; } await fs.rm(file(k), { force: true }); }
export async function users() { const p = await db(); if (p) return (await p.query("select * from users order by created")).rows.map((u) => ({ ...u, created: new Date(u.created).toISOString() })); try { return JSON.parse(await fs.readFile(USERS, "utf8")); } catch { return []; } }
export async function addUser(u) { const p = await db(); if (p) { await p.query("insert into users (id, email, name, hash, created) values ($1, $2, $3, $4, $5) on conflict (email) do update set name = excluded.name, hash = excluded.hash", [u.id, u.email, u.name, u.hash, u.created]); return; } const L = (await users()).filter((x) => x.email !== u.email); L.push(u); await saveFileUsers(L); }
export async function removeUsers(pred) { const p = await db(); const L = await users(); const gone = L.filter(pred); if (p) { for (const u of gone) await p.query("delete from users where id = $1", [u.id]); return gone; } await saveFileUsers(L.filter((u) => !pred(u))); return gone; }
async function saveFileUsers(L) { await fs.mkdir(ROOT, { recursive: true }); await fs.writeFile(USERS + ".tmp", JSON.stringify(L, null, 2)); await fs.rename(USERS + ".tmp", USERS); }
/* The files, for copying into Postgres. */
export async function fileDocs() { let names = []; try { names = (await fs.readdir(DOCS)).filter((n) => n.endsWith(".json")); } catch { return []; } const out = []; for (const n of names) { try { const j = JSON.parse(await fs.readFile(path.join(DOCS, n), "utf8")); if (typeof j.key === "string") out.push(j); } catch { /* skip a broken file */ } } return out; }
export async function fileUsers() { try { return JSON.parse(await fs.readFile(USERS, "utf8")); } catch { return []; } }
