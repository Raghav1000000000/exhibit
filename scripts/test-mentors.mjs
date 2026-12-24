/* Local testing only. Adds sign-in-able mentor accounts to .data, clearly marked "(test)".
   They have no reviews, no sessions and no links, so nothing about them pretends to be real.
     npm run mentors:add      add or refresh them
     npm run mentors:remove   take them all out again
   Every test mentor signs in with its email below and the password TEST_PASSWORD. */
import { randomBytes, randomUUID, scrypt } from "crypto";
import { addUser, close, drop, get, put, removeUsers, users } from "./store.mjs";

if (process.env.NODE_ENV === "production") { console.error("Refusing to add test mentors in production."); process.exit(1); }
export const TEST_PASSWORD = "test-mentor-2026";
const DOMAIN = "mentors.example.test";
const tz = "Asia/Kolkata";
const M = [
  { name: "Asha Rao", headline: "Backend engineer: APIs, databases and queues", topics: ["Web development", "Cloud and DevOps"], rate: 1200, formats: ["chat", "video"], days: [1, 3], from: "19:00", to: "21:00", languages: "English, Hindi", bio: "Test profile. Pretend I have spent several years building APIs and background jobs. Pitch me a backend problem: slow queries, a queue that drops work, or an API design you are unsure about." },
  { name: "Kabir Sethi", headline: "Machine learning: from notebook to working model", topics: ["AI and machine learning", "Data"], rate: 0, formats: ["chat"], days: [5, 6], from: "10:00", to: "13:00", languages: "English", bio: "Test profile. Free sessions, chat only. Bring a notebook that does not generalise, a dataset you cannot clean, or a model you cannot explain, and we will work through it together." },
  { name: "Meera Iyer", headline: "Android and Flutter developer", topics: ["Mobile apps", "Design"], rate: 800, formats: ["video"], days: [0, 2, 4], from: "18:00", to: "20:30", languages: "English, Tamil", bio: "Test profile. Video calls about mobile apps: state that will not behave, layouts that break on small phones, and getting a first app ready for the store." },
  { name: "Dev Malhotra", headline: "Interview practice for software roles", topics: ["Career and interviews", "Web development"], rate: 600, formats: ["chat", "video"], days: [2, 4, 6], from: "20:00", to: "22:00", languages: "English, Hindi", bio: "Test profile. Mock interviews built around your own projects: how to explain what you built, the decisions you made, and the questions you are likely to be asked about them." },
  { name: "Nisha Varma", headline: "Embedded systems: Arduino, ESP32 and sensors", topics: ["Hardware and robotics"], rate: 0, formats: ["chat", "video"], days: [6], from: "11:00", to: "16:00", languages: "English", bio: "Test profile. Free help with hardware projects: wiring, reading sensors, boards that keep resetting, and turning a breadboard demo into something that runs for a week." },
];
const hash = (pw) => new Promise((ok, no) => { const s = randomBytes(16); scrypt(pw, s, 64, (e, k) => (e ? no(e) : ok(`${s.toString("hex")}:${k.toString("hex")}`))); });
const email = (n) => `${n.toLowerCase().replace(/[^a-z]+/g, ".")}@${DOMAIN}`;

async function remove() {
  const all = await users(), test = all.filter((u) => u.email.endsWith("@" + DOMAIN)); const ids = test.map((u) => `credentials:${u.id}`);
  for (const uid of ids) { const h = await get(`handle-of:${uid}`); if (h) await drop(`handle:${h}`); for (const k of ["handle-of", "mentor", "ws", "connect", "reviews", "finished", "slots", "notes", "views", "mentor-hidden"]) await drop(`${k}:${uid}`); }
  const idx = (await get("mentors")) ?? []; await put("mentors", idx.filter((u) => !ids.includes(u)));
  await removeUsers((u) => u.email.endsWith("@" + DOMAIN)); return test.length;
}
async function add() {
  const removed = await remove(); const idx = (await get("mentors")) ?? []; const now = new Date().toISOString();
  for (const m of M) {
    const u = { id: randomUUID(), email: email(m.name), name: `${m.name} (test)`, hash: await hash(TEST_PASSWORD), created: now }; await addUser(u); const uid = `credentials:${u.id}`;
    let h = `${m.name.toLowerCase().replace(/[^a-z]+/g, "-")}-test`, n = 2; while (await get(`handle:${h}`)) h = `${h.replace(/-\d+$/, "")}-${n++}`;
    await put(`handle:${h}`, uid); await put(`handle-of:${uid}`, h);
    await put(`mentor:${uid}`, { name: u.name, photo: "", headline: m.headline, bio: m.bio, topics: m.topics, languages: m.languages, links: { github: "", linkedin: "", website: "" }, rate: m.rate, formats: m.formats, days: m.days, from: m.from, to: m.to, tz, meet: m.formats.includes("video") ? `https://meet.example.com/${h}` : "", live: true, since: now });
    idx.push(uid); console.log(`${u.name.padEnd(22)} ${u.email.padEnd(40)} /mentors/${h}`);
  }
  await put("mentors", [...new Set(idx)]);
  console.log(`\n${M.length} test mentors added${removed ? ` (replaced ${removed})` : ""}. Password for all: see TEST_PASSWORD in scripts/test-mentors.mjs`);
}
if (process.argv[2] === "remove") console.log(`${await remove()} test mentors removed.`); else await add();
await close();
