import { answer } from "@/lib/answer";
import { cleanStart, makeMentor, overview, people, removeMentor, removePerson, setDisabled } from "@/lib/admin";
import { Stop, isAdmin, ledger, mentorOf, saveMentor, settle } from "@/lib/deals";
import { getDoc, setDoc } from "@/lib/db";
import { body, myId } from "@/lib/session";
const gate = async () => { const uid = await myId(); if (!isAdmin(uid)) throw new Stop("Not found", 404); return uid!; };
export const GET = (req: Request) => answer(async () => {
  await gate(); const v = new URL(req.url).searchParams.get("view"); if (v === "overview") return overview(); if (v === "people") return people();
  const ids = (await getDoc<string[]>("mentors")) ?? []; return { deals: await ledger(), mentors: await Promise.all(ids.map(async (id) => { const m = await mentorOf(id); return { id, name: m.name, headline: m.headline, live: m.live, hidden: Boolean(await getDoc(`mentor-hidden:${id}`)) }; })) };
});
export const POST = (req: Request) => answer(async () => {
  const me = await gate(); const b = await body(req); if (!b) throw new Stop("Invalid request");
  if (typeof b.uid === "string" && /^(credentials|github):[\w-]{1,80}$/.test(b.uid)) {
    if (b.action === "disable" || b.action === "enable") await setDisabled(b.uid, b.action === "disable", me);
    else if (b.action === "delete") await removePerson(b.uid, me);
    else if (b.action === "make-mentor") await makeMentor(b.uid, cleanStart(b));
    else if (b.action === "remove-mentor") await removeMentor(b.uid);
    else throw new Stop("Invalid request");
    return { ok: true };
  }
  if (typeof b.id !== "string") throw new Stop("Invalid request");
  if (b.action === "hide" || b.action === "show") { await setDoc(`mentor-hidden:${b.id}`, b.action === "hide"); if (b.action === "hide") { const m = await mentorOf(b.id); await saveMentor(b.id, m.name, { ...m, live: false }); } } else await settle(b.id, b); return { ok: true };
});
