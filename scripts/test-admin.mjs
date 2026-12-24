/* Local testing only. Adds one admin account and puts it in ADMIN_IDS in .env.local. Restart the app afterwards.
     npm run admin:test            add or reset it
     npm run admin:test -- remove  take it out again
   Sign in with ADMIN_EMAIL and ADMIN_PASSWORD below. Never use this on a deployed site. */
import { randomBytes, randomUUID, scrypt } from "crypto";
import { promises as fs } from "fs";
import path from "path";
import { addUser, close, removeUsers, users } from "./store.mjs";

if (process.env.NODE_ENV === "production") { console.error("Refusing to add a test admin in production."); process.exit(1); }
const ADMIN_EMAIL = "admin@exhibit.test", ADMIN_PASSWORD = "admin123";
const ENV = path.join(process.cwd(), ".env.local");
const hash = (pw) => new Promise((ok, no) => { const s = randomBytes(16); scrypt(pw, s, 64, (e, k) => (e ? no(e) : ok(`${s.toString("hex")}:${k.toString("hex")}`))); });
async function setIds(edit) {
  let env = await fs.readFile(ENV, "utf8").catch(() => ""); const line = env.match(/^ADMIN_IDS=(.*)$/m);
  const ids = edit(new Set((line?.[1] ?? "").split(",").map((x) => x.trim()).filter(Boolean))); const next = `ADMIN_IDS=${[...ids].join(",")}`;
  env = line ? env.replace(/^ADMIN_IDS=.*$/m, next) : `${env.replace(/\n?$/, "\n")}${next}\n`; await fs.writeFile(ENV, env);
}

const all = await users(), old = all.find((u) => u.email === ADMIN_EMAIL);
if (process.argv[2] === "remove") {
  if (old) { await removeUsers((u) => u.email === ADMIN_EMAIL); await setIds((s) => (s.delete(`credentials:${old.id}`), s)); }
  console.log(old ? "Test admin removed. Restart the app." : "There was no test admin.");
} else {
  const u = old ?? { id: randomUUID(), email: ADMIN_EMAIL, name: "Admin (test)", created: new Date().toISOString() }; u.hash = await hash(ADMIN_PASSWORD);
  await addUser(u); await setIds((s) => s.add(`credentials:${u.id}`));
  console.log(`Test admin ready: ${ADMIN_EMAIL}. Password: see ADMIN_PASSWORD in scripts/test-admin.mjs. Restart the app, then open /app/admin.`);
}
await close();
