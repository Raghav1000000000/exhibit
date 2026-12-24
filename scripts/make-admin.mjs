/* Makes an account an administrator by adding its id to ADMIN_IDS in .env.local. Restart the app afterwards.
     npm run admin:add -- you@example.com      (an email account)
     npm run admin:add -- github:12345         (an account id, shown on /app/admin) */
import { promises as fs } from "fs";
import path from "path";
import { close, users } from "./store.mjs";
const who = (process.argv[2] ?? "").trim(); if (!who) { console.error("Give an email address or an account id."); process.exit(1); }
let uid = who; if (who.includes("@")) { const u = (await users()).find((x) => x.email === who.toLowerCase()); await close(); if (!u) { console.error(`No email account found for ${who}. Sign up in the app first.`); process.exit(1); } uid = `credentials:${u.id}`; }
if (!/^(credentials|github):[\w-]+$/.test(uid)) { console.error("That is not an account id."); process.exit(1); }
const f = path.join(process.cwd(), ".env.local"); let env = await fs.readFile(f, "utf8").catch(() => ""); const line = env.match(/^ADMIN_IDS=(.*)$/m); const ids = new Set((line?.[1] ?? "").split(",").map((x) => x.trim()).filter(Boolean)); ids.add(uid);
env = line ? env.replace(/^ADMIN_IDS=.*$/m, `ADMIN_IDS=${[...ids].join(",")}`) : `${env.replace(/\n?$/, "\n")}ADMIN_IDS=${[...ids].join(",")}\n`; await fs.writeFile(f, env);
console.log(`${who} is now an admin. Restart the app for it to take effect.`);
