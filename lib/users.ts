import "server-only";
import { randomBytes, randomUUID, scrypt, timingSafeEqual } from "crypto";
import { promises as fs } from "fs";
import path from "path";
import { pool, usingPostgres } from "./db";
/* Email accounts. Postgres table users when DATABASE_URL is set, otherwise .data/users.json. */
export interface User { id: string; email: string; name: string; hash: string; created: string }
const FILE = path.join(process.cwd(), ".data", "users.json");
const readFileUsers = async (): Promise<User[]> => { try { return JSON.parse(await fs.readFile(FILE, "utf8")); } catch (e) { if ((e as NodeJS.ErrnoException).code === "ENOENT") return []; throw e; } };
const writeFileUsers = async (L: User[]) => { await fs.mkdir(path.dirname(FILE), { recursive: true }); await fs.writeFile(FILE + ".tmp", JSON.stringify(L, null, 2)); await fs.rename(FILE + ".tmp", FILE); };
const row = (r: { id: string; email: string; name: string; hash: string; created: Date | string }): User => ({ id: r.id, email: r.email, name: r.name, hash: r.hash, created: new Date(r.created).toISOString() });
const derive = (pw: string, salt: Buffer) => new Promise<Buffer>((ok, no) => scrypt(pw, salt, 64, (e, k) => (e ? no(e) : ok(k))));
const makeHash = async (pw: string) => { const s = randomBytes(16); return `${s.toString("hex")}:${(await derive(pw, s)).toString("hex")}`; };
const check = async (pw: string, stored: string) => { const [s, k] = stored.split(":").map((x) => Buffer.from(x, "hex")); return timingSafeEqual(await derive(pw, s), k); };
const DUMMY = `${"0".repeat(32)}:${"0".repeat(128)}`;
export const normal = (e: string) => e.trim().toLowerCase();

let queue: Promise<unknown> = Promise.resolve();
const serial = <T,>(fn: () => Promise<T>): Promise<T> => { const job = queue.then(fn); queue = job.catch(() => {}); return job; };

export async function createUser(email: string, name: string, pw: string): Promise<User | null> {
  const u: User = { id: randomUUID(), email: normal(email), name: name.trim(), hash: await makeHash(pw), created: new Date().toISOString() };
  if (usingPostgres()) { const r = await (await pool()).query("insert into users (id, email, name, hash, created) values ($1, $2, $3, $4, $5) on conflict (email) do nothing returning *", [u.id, u.email, u.name, u.hash, u.created]); return r.rows.length ? row(r.rows[0]) : null; }
  return serial(async () => { const all = await readFileUsers(); if (all.some((x) => x.email === u.email)) return null; await writeFileUsers([...all, u]); return u; });
}
export async function allUsers(): Promise<User[]> {
  if (usingPostgres()) return (await (await pool()).query("select * from users order by created")).rows.map(row);
  return readFileUsers();
}
export async function findUser(email: string): Promise<User | null> {
  if (usingPostgres()) { const r = await (await pool()).query("select * from users where email = $1", [normal(email)]); return r.rows.length ? row(r.rows[0]) : null; }
  return (await readFileUsers()).find((x) => x.email === normal(email)) ?? null;
}
export function dropUser(id: string): Promise<void> {
  if (usingPostgres()) return pool().then((p) => p.query("delete from users where id = $1", [id])).then(() => undefined);
  return serial(async () => { await writeFileUsers((await readFileUsers()).filter((u) => u.id !== id)); });
}
const tries = new Map<string, { n: number; until: number }>();
export async function verifyUser(email: string, pw: string): Promise<User | null> {
  const k = normal(email), now = Date.now(), t = tries.get(k);
  if (t && t.until > now && t.n >= 8) throw new Error("TooMany");
  const u = await findUser(k);
  const ok = await check(pw, u?.hash ?? DUMMY); // same work whether or not the account exists
  if (u && ok) { tries.delete(k); return u; }
  if (tries.size > 5000) tries.clear();
  tries.set(k, t && t.until > now ? { n: t.n + 1, until: t.until } : { n: 1, until: now + 15 * 60_000 });
  return null;
}
