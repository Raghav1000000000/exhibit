import "server-only";
import { allDocs, deleteDoc, getDoc, handleFor, setDoc, updateDoc } from "./db";
import { Stop, isAdmin, ledger, mentorOf } from "./deals";
import { OPEN, TOPICS, blankMentor, type Deal, type Mentor } from "./mentor";
import type { Note } from "./profile";
import type { Saved } from "./store";
import { allUsers, dropUser } from "./users";

/* Reads every document. Fine for a few thousand accounts; replace with database queries and summary tables beyond that. */
type D = { key: string; v: unknown; at: number; born: number };
const scan = async (): Promise<D[]> => (await allDocs()).map((d) => ({ key: d.key, v: d.v, at: d.updated, born: d.created }));
const day = (t: number) => new Date(t).toISOString().slice(0, 10);
export interface Person { uid: string; name: string; email: string; via: string; joined: string; active: string; projects: number; published: number; site: boolean; handle: string; mentor: boolean; mentorRole: boolean; notes: number; size: number; disabled: boolean; admin: boolean }
export async function people(): Promise<Person[]> {
  const D = await scan(), by = new Map(D.map((d) => [d.key, d])); const cred = new Map((await allUsers()).map((u) => [`credentials:${u.id}`, u]));
  const uids = new Set<string>([...cred.keys(), ...D.filter((d) => /^(handle-of|ws):/.test(d.key)).map((d) => d.key.replace(/^(handle-of|ws):/, ""))]);
  return [...uids].map((uid) => {
    const u = cred.get(uid), ws = by.get(`ws:${uid}`), s = ws?.v as Saved | undefined, h = by.get(`handle-of:${uid}`); const m = by.get(`mentor:${uid}`)?.v as { live?: boolean; name?: string; since?: string } | undefined;
    return { uid, name: u?.name || s?.folio?.name || m?.name || "No name", email: u?.email ?? "", via: uid.split(":")[0] === "credentials" ? "Email" : "GitHub", joined: u?.created ?? new Date(h?.born ?? ws?.born ?? Date.now()).toISOString(), active: ws ? new Date(ws.at).toISOString() : "", projects: s?.projects?.length ?? 0, published: s?.folio?.published?.length ?? 0, site: !!s?.folio?.site, handle: (h?.v as string) ?? "", mentor: !!m?.live, mentorRole: !!m?.since, notes: ((by.get(`notes:${uid}`)?.v as Note[]) ?? []).length, size: ws ? JSON.stringify(ws.v).length : 0, disabled: !!by.get(`disabled:${uid}`)?.v, admin: isAdmin(uid) };
  }).sort((a, b) => b.joined.localeCompare(a.joined));
}
export async function overview() {
  const D = await scan(), P = await people(), now = Date.now(), ago = (n: number) => now - n * 864e5; const ws = D.filter((d) => d.key.startsWith("ws:")).map((d) => d.v as Saved); const projects = ws.flatMap((s) => s.projects ?? []);
  const count = <T,>(L: T[], f: (x: T) => string) => Object.entries(L.reduce<Record<string, number>>((a, x) => { const k = f(x); a[k] = (a[k] ?? 0) + 1; return a; }, {})).sort((a, b) => b[1] - a[1]);
  const days = Array.from({ length: 30 }, (_, i) => day(ago(29 - i))); const joins = days.map((d) => P.filter((p) => p.joined.slice(0, 10) === d).length);
  const views = D.filter((d) => d.key.startsWith("views:")).flatMap((d) => Object.values(d.v as Record<string, Record<string, number>>)); const opens = days.map((d) => views.reduce((n, v) => n + (v[d] ?? 0), 0));
  const deals = (await ledger()); const paid = deals.filter((x) => ["held", "due", "paid out"].includes(x.money));
  return { people: P.length, joined7: P.filter((p) => new Date(p.joined).getTime() > ago(7)).length, active7: P.filter((p) => p.active && new Date(p.active).getTime() > ago(7)).length, withProject: P.filter((p) => p.projects).length, disabled: P.filter((p) => p.disabled).length, projects: projects.length, published: P.reduce((n, p) => n + p.published, 0), sites: P.filter((p) => p.site).length, jobs: ws.reduce((n, s) => n + (s.jobs?.length ?? 0), 0), stories: projects.filter((p) => p.answers).length, notes: P.reduce((n, p) => n + p.notes, 0), mentors: P.filter((p) => p.mentor).length,
    sessions: count(deals, (x) => x.status), money: { currency: paid[0]?.price?.currency ?? "INR", fees: paid.reduce((n, x) => n + x.price!.learnerFee + x.price!.mentorFee, 0), owed: deals.filter((x) => x.money === "due").reduce((n, x) => n + x.price!.payout, 0), waiting: deals.filter((x) => x.money === "due" || x.money === "refunding" || (x.problem && !x.problem.resolved)).length },
    kinds: count(projects, (p) => p.category).slice(0, 8), sources: count(projects, (p) => p.origin?.kind ?? "manual"), days, joins, opens, storage: D.reduce((n, d) => n + JSON.stringify(d.v).length, 0), biggest: Math.max(0, ...P.map((p) => p.size)) };
}
export async function setDisabled(uid: string, on: boolean, by: string) {
  if (uid === by) throw new Stop("You cannot disable your own account."); if (isAdmin(uid)) throw new Stop("Remove this account from ADMIN_IDS first.");
  await setDoc(`disabled:${uid}`, on); if (on) await updateDoc<{ live?: boolean } | null>(`mentor:${uid}`, (m) => (m ? { ...m, live: false } : m));
}
const hasOpen = async (uid: string, as?: "mentor") => { const ids = (await getDoc<string[]>(`deals-of:${uid}`)) ?? []; for (const id of ids) { const d = await getDoc<Deal>(`deal:${id}`); if (d && (!as || d.mentor === uid) && (OPEN.includes(d.status) || (d.payment && !d.paidOut && !d.refund.length && d.status === "done"))) return true; } return false; };
/* Deletes an account and everything only it uses. Session records stay, because the other person and the money trail need them. */
export async function removePerson(uid: string, by: string) {
  if (uid === by) throw new Stop("You cannot delete your own account here."); if (isAdmin(uid)) throw new Stop("Remove this account from ADMIN_IDS first.");
  if (await hasOpen(uid)) throw new Stop("This account has open or unsettled sessions. Settle them first.");
  const h = await getDoc<string>(`handle-of:${uid}`);
  for (const k of [`ws:${uid}`, `handle-of:${uid}`, `mentor:${uid}`, `connect:${uid}`, `notes:${uid}`, `views:${uid}`, `reviews:${uid}`, `finished:${uid}`, `slots:${uid}`, `pair:${uid}`, `mentor-hidden:${uid}`, ...(h ? [`handle:${h}`] : [])]) await deleteDoc(k);
  await updateDoc<string[]>("mentors", (o) => (o ?? []).filter((x) => x !== uid)); await setDoc(`disabled:${uid}`, true); if (uid.startsWith("credentials:")) await dropUser(uid.slice(12));
}

/* Mentors are added by an admin. The admin sets the basics; the mentor completes the profile on their desk. */
export interface MentorStart { headline: string; topics: string[]; rate: number; formats: ("chat" | "video")[] }
export function cleanStart(b: Record<string, unknown>): MentorStart {
  const headline = String(b.headline ?? "").trim().slice(0, 120); if (headline.length < 10) throw new Stop("Write a headline of at least 10 characters.");
  const topics = Array.isArray(b.topics) ? b.topics.filter((t): t is string => typeof t === "string" && TOPICS.includes(t)).slice(0, 6) : []; if (!topics.length) throw new Stop("Choose at least one topic.");
  const rate = Math.round(Number(b.rate)); if (!Number.isFinite(rate) || rate < 0 || rate > 100_000) throw new Stop("Enter an hourly rate from 0 (free) to 100,000.");
  const formats = (Array.isArray(b.formats) ? b.formats : []).filter((f): f is "chat" | "video" => f === "chat" || f === "video"); if (!formats.length) throw new Stop("Choose chat, video or both.");
  return { headline, topics, rate, formats: [...new Set(formats)] };
}
export async function makeMentor(uid: string, s: MentorStart) {
  if (await getDoc(`disabled:${uid}`)) throw new Stop("Enable this account first.");
  const P = (await people()).find((p) => p.uid === uid); if (!P) throw new Stop("That account was not found.", 404);
  const old = await mentorOf(uid); if (old.since) throw new Stop("This account is already a mentor.");
  const m: Mentor = { ...blankMentor(P.name), ...s, since: new Date().toISOString(), live: false };
  await handleFor(uid, P.name); await setDoc(`mentor:${uid}`, m); await deleteDoc(`mentor-hidden:${uid}`);
  await updateDoc<string[]>("mentors", (o) => (o?.includes(uid) ? o : [...(o ?? []), uid]));
  return { ok: true };
}
export async function removeMentor(uid: string) {
  const m = await mentorOf(uid); if (!m.since) throw new Stop("This account is not a mentor.");
  if (await hasOpen(uid, "mentor")) throw new Stop("This mentor has open or unsettled sessions. Settle them first, or hide the profile instead.");
  await deleteDoc(`mentor:${uid}`); await deleteDoc(`mentor-hidden:${uid}`); await updateDoc<string[]>("mentors", (o) => (o ?? []).filter((x) => x !== uid));
  return { ok: true };
}
export { isAdmin };
