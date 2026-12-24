import { CRITERIA, type Project } from "./data";
import { DATA_IMG } from "./resolve";

export interface Post { id: string; title: string; place: string; from: string; to: string; note: string }
export interface Profile { headline: string; location: string; status: string; photo: string; email: string; links: { github: string; linkedin: string; website: string }; skills: string[]; work: Post[]; study: Post[]; show: { email: boolean; location: boolean; skills: boolean; work: boolean; study: boolean }; notes: boolean }
export interface Task { id: string; t: string; done: boolean }
export interface Track { stage: Stage | ""; next: string; due: string; tasks: Task[]; memo: string }
export interface Event { id: string; at: string; kind: string; text: string; project?: string }
export interface Note { id: string; at: string; project: string; title: string; about: string; text: string; from: string; read: boolean; done: boolean }
export interface Inbox { notes: Note[]; views: Record<string, Record<string, number>> }
export const STAGES = ["Idea", "Building", "Finished", "Maintained", "Paused"] as const;
export type Stage = (typeof STAGES)[number];
export const ABOUT = ["Overall", "The story", "The screens", "The technical part"] as const;
export const STATUSES = ["", "Open to work", "Looking for an internship", "Available for freelance work", "Open to collaboration", "Not looking"];
export const blankProfile = (): Profile => ({ headline: "", location: "", status: "", photo: "", email: "", links: { github: "", linkedin: "", website: "" }, skills: [], work: [], study: [], show: { email: false, location: true, skills: true, work: true, study: true }, notes: true });
export const blankTrack = (): Track => ({ stage: "", next: "", due: "", tasks: [], memo: "" });
export const newId = () => Math.random().toString(36).slice(2, 10);
export const today = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10); };
export const href = (u: string) => { const v = u.trim(); if (!v) return ""; try { const x = new URL(/^[a-z][a-z\d+.-]*:/i.test(v) ? v : `https://${v}`); return /^https?:$/.test(x.protocol) && x.hostname.includes(".") ? x.href : ""; } catch { return ""; } };
export const isEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim());
const str = (v: unknown, n = 300) => (typeof v === "string" ? v.slice(0, n) : "");
const posts = (v: unknown): Post[] => (Array.isArray(v) ? v : []).slice(0, 30).map((x) => ({ id: str(x?.id), title: str(x?.title), place: str(x?.place), from: str(x?.from, 20), to: str(x?.to, 20), note: str(x?.note, 800) })).filter((x) => x.title || x.place);
/* What visitors may see. Anything switched off is removed here, on the server, not hidden in the page. */
export function publicProfile(p: Profile): Profile {
  const s = { ...blankProfile().show, ...p.show };
  return { headline: str(p.headline), location: s.location ? str(p.location) : "", status: str(p.status, 60), photo: DATA_IMG.test(p.photo) ? p.photo : "", email: s.email && isEmail(str(p.email)) ? str(p.email) : "", links: { github: href(str(p.links?.github)), linkedin: href(str(p.links?.linkedin)), website: href(str(p.links?.website)) }, skills: s.skills && Array.isArray(p.skills) ? p.skills.slice(0, 40).map((x) => str(x, 60)).filter(Boolean) : [], work: s.work ? posts(p.work) : [], study: s.study ? posts(p.study) : [], show: s, notes: p.notes !== false };
}
export const uses = (p: Project, skill: string) => { const k = skill.toLowerCase(); return [...p.stack, ...p.analysis.tech.map((t) => t.name)].some((t) => t.toLowerCase() === k); };

export interface Advice { id: string; project?: string; area: string; title: string; body: string; href: string; act: string; weight: number }
/* Feedback worked out from what is actually saved. Each point disappears when it is dealt with. */
export function review(o: { projects: Project[]; profile: Profile; folio: { line: string; about: string; site: boolean; published: string[]; hidden: string[]; name: string }; drafts: Record<string, { text: Record<string, string> }>; track: Record<string, Track>; inbox: Inbox }): Advice[] {
  const A: Advice[] = []; const { profile: f, folio } = o; const me = (id: string, weight: number, title: string, body: string, act = "Add it", href = "/app/profile") => A.push({ id, area: "You", title, body, href, act, weight });
  if (!f.headline.trim()) me("headline", 8, "Say what you do in one line", "Your headline is the first thing under your name. It is empty.");
  if (!folio.about.trim()) me("about", 6, "Write two sentences about yourself", "Your portfolio has no introduction.");
  if (!Object.values(f.links).some((x) => href(x)) && !(f.show.email && isEmail(f.email))) me("contact", 9, "Give people a way to reach you", "There is no public link or email, so an interested reader has nowhere to go.");
  Object.entries(f.links).forEach(([k, v]) => { if (v.trim() && !href(v)) me(`bad-${k}`, 7, `Check your ${k === "github" ? "GitHub" : k === "linkedin" ? "LinkedIn" : "website"} link`, "It is not a full web address, so it is left off your public page.", "Fix it"); });
  const bare = f.skills.filter((s) => !o.projects.some((p) => uses(p, s)));
  if (o.projects.length && bare.length) me("skills", 4, `${bare.length} ${bare.length === 1 ? "skill has" : "skills have"} no project behind ${bare.length === 1 ? "it" : "them"}`, `Nothing you imported shows ${bare.slice(0, 4).join(", ")}${bare.length > 4 ? " and more" : ""}. Add a project that uses ${bare.length === 1 ? "it" : "them"}, or be ready to explain.`, "Review skills");
  if (!f.skills.length) me("noskills", 4, "List your skills", "Exhibit can suggest the ones your projects already show.");
  if (!o.projects.length) me("noproject", 10, "Add your first project", "There is nothing to show yet.", "Add a project", "/app/analyze");
  const listed = folio.published.filter((x) => !folio.hidden.includes(x));
  if (folio.site && !listed.length) me("empty", 10, "Your public portfolio is empty", "It is online, but no published project is listed on it.", "Choose projects", "/app/portfolio");
  if (!folio.site && listed.length) me("offline", 5, "Put your portfolio online", `${listed.length} published ${listed.length === 1 ? "page is" : "pages are"} ready, but the portfolio that links ${listed.length === 1 ? "it" : "them"} together is not.`, "Open builder", "/app/portfolio");
  for (const p of o.projects) {
    const add = (id: string, area: string, weight: number, title: string, body: string, act: string, to: string) => A.push({ id: `${p.id}:${id}`, project: p.id, area, title, body, act, href: to, weight });
    const studio = `/app/studio?project=${p.id}&format=case`, d = o.drafts[`${p.id}:case`]?.text; const tx = (k: "summary" | "problem" | "approach" | "outcome") => (d?.[k] ?? p.text[k].plain).trim(); const live = folio.published.includes(p.id);
    if (!tx("problem")) add("problem", "Story", 8, "Say what problem it solves", "The problem section is empty, so a reader cannot tell why this exists.", "Answer questions", `/app/write/${p.id}`);
    if (!tx("approach")) add("approach", "Story", 5, "Explain one choice you made", "The approach section is empty. One decision and its reason is enough.", "Answer questions", `/app/write/${p.id}`);
    const words = tx("summary").split(/\s+/).filter(Boolean).length; if (words > 45) add("long", "Story", 3, "Shorten the summary", `It is ${words} words. Around 25 reads faster.`, "Edit it", studio);
    if (!p.shots.length) add("shots", "Screens", live ? 8 : 6, "Show what it looks like", "There are no screenshots.", "Add screenshots", studio); else if (p.shots.length === 1) add("shots1", "Screens", 2, "Add a second screenshot", "One image shows a screen. Two show how it is used.", "Add one", studio);
    const bad = p.claims.filter((c) => c.status === "unverified"); if (bad.length) add("claims", "Evidence", 7, `${bad.length} ${bad.length === 1 ? "statement has" : "statements have"} no evidence`, bad[0].why || "Nothing in the files supports it.", "Check it", `${studio}&verify=1`);
    if (!p.role.trim()) add("role", "Story", 3, "Say what your part was", "Your role is not given.", "Set your role", `/app/analyze/${p.id}`);
    const risk = p.analysis.quality.filter((q) => q.kind === "risk"); if (risk.length) add("risk", "Code", 7, risk[0].title, risk[0].body, "See the finding", `/app/analyze/${p.id}`);
    const ready = CRITERIA.filter((c) => c !== "Page").every((c) => p.readiness[c] > 0); if (!live && ready) add("publish", "Page", 6, "This one is ready to publish", "It has a story, a stack, evidence and screens.", "Publish it", "/app/portfolio");
    const t = o.track[p.id]; if (t?.due && t.due < today() && t.stage !== "Finished" && t.stage !== "Paused") add("late", "Progress", 6, "The date you set has passed", t.next ? `Next step: ${t.next}` : "Move the date or finish the step.", "Update it", "/app/profile?tab=projects");
    const n = o.inbox.notes.filter((x) => x.project === p.id && !x.done).length; if (n > 1) add("notes", "Readers", 5, `${n} reader notes are still open`, "Deal with them or mark them done.", "Read them", "/app/profile?tab=feedback");
  }
  return A.sort((a, b) => b.weight - a.weight);
}
