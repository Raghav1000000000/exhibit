/* Sets up Postgres and copies the existing .data files into it.
     npm run db:setup               create tables, copy anything not already there
     npm run db:setup -- --check    only test the connection and show counts
   Needs DATABASE_URL in .env.local, for example from Neon or Supabase. Safe to run more than once:
   existing rows in Postgres are kept, never overwritten. The .data folder is left untouched as a backup. */
import { close, db, fileDocs, fileUsers, usingPostgres } from "./store.mjs";

if (!usingPostgres) { console.error("DATABASE_URL is not set. Add it to .env.local (see README: Database), then run this again."); process.exit(1); }
const p = await db().catch((e) => { console.error("Could not connect to Postgres: " + e.message); process.exit(1); });
const count = async () => { const d = await p.query("select count(*)::int as n from docs"), u = await p.query("select count(*)::int as n from users"); return { docs: d.rows[0].n, users: u.rows[0].n }; };
console.log("Connected. Tables are ready.");
if (process.argv.includes("--check")) { const c = await count(); console.log(`Postgres has ${c.users} accounts and ${c.docs} documents.`); await close(); process.exit(0); }
const U = await fileUsers(), D = await fileDocs(); let u = 0, d = 0;
for (const x of U) { const r = await p.query("insert into users (id, email, name, hash, created) values ($1, $2, $3, $4, $5) on conflict do nothing", [x.id, x.email, x.name ?? "", x.hash, x.created ?? new Date().toISOString()]); u += r.rowCount; }
for (const x of D) { const r = await p.query("insert into docs (key, v) values ($1, $2) on conflict (key) do nothing", [x.key, JSON.stringify(x.v)]); d += r.rowCount; }
const c = await count();
console.log(`Copied ${u} of ${U.length} accounts and ${d} of ${D.length} documents from .data (the rest were already there).`);
console.log(`Postgres now has ${c.users} accounts and ${c.docs} documents. Restart the app to use it.`);
await close();
