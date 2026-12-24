"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { MotionConfig } from "framer-motion";
import { SessionProvider, useSession } from "next-auth/react";
import { FORMATS, type FormatId, type Level, type Project, type ShotId, type Tone } from "./data";
import { blankProfile, newId, today, type Event, type Inbox, type Note, type Profile, type Track } from "./profile";
import type { Job } from "./match";
import { EXAMPLE } from "./example";

export interface Draft { tone: Tone; text: Record<string, string>; shots: ShotId[]; uploads: string[] }
export interface Report { id: string; projectId: string; format: FormatId; when: string }
export interface Folio { template: "monograph" | "index" | "contact"; style: "essay" | "spec" | "visual"; shots: boolean; tech: boolean; order: string[]; hidden: string[]; published: string[]; site: boolean; name: string; line: string; about: string; cover: Record<string, ShotId> }
export interface Saved { projects: Project[]; drafts: Record<string, Draft>; reports: Report[]; folio: Folio; reduce: boolean; tone: Tone; plan: Record<string, boolean>; noted: Record<string, boolean>; profile: Profile; track: Record<string, Track>; log: Event[]; jobs: Job[] }
const blank = (name = ""): Saved => ({ projects: [], drafts: {}, reports: [], reduce: false, tone: "plain", plan: {}, noted: {}, profile: blankProfile(), track: {}, log: [], jobs: [], folio: { template: "monograph", style: "essay", shots: true, tech: true, order: [], hidden: [], published: [], site: false, name, line: "", about: "", cover: {} } });
type SaveState = "saved" | "saving" | "error";
interface Ctx extends Saved {
  ready: boolean; failed: boolean; handle: string; save: SaveState; project: (id: string) => Project | undefined; set: (p: Partial<Saved> | ((s: Saved) => Partial<Saved>)) => void;
  toast: (m: string) => void; toasts: { id: number; m: string }[]; addProject: (p: Omit<Project, "id">) => string; updateProject: (id: string, p: Partial<Project>) => void; removeProject: (id: string) => void; addReport: (projectId: string, format: FormatId) => void;
  admin: boolean; mentor: boolean; inbox: Inbox; changeNote: (id: string, p: Partial<Pick<Note, "read" | "done">> | null) => void;
}
const C = createContext<Ctx>(null as unknown as Ctx);
export const useStore = () => useContext(C);
function live(p: Project, s: Saved): Project {
  const d = s.drafts[draftKey(p.id, "case")]?.text; const n = (["summary", "problem", "approach"] as const).filter((k) => (d?.[k] ?? p.text[k].plain).trim()).length;
  return { ...p, readiness: { ...p.readiness, Story: (n === 3 ? 2 : n ? 1 : 0) as Level, Screens: (p.shots.length > 1 ? 2 : p.shots.length) as Level, Page: (s.folio.published.includes(p.id) ? 2 : 0) as Level } };
}
const noop = () => {};
/* The history is written by comparing the workspace before and after a change, so every route into a change is recorded. */
function record(o: Saved, n: Saved): Saved {
  const E: Omit<Event, "id" | "at">[] = []; const name = (id: string) => (n.projects.find((p) => p.id === id) ?? o.projects.find((p) => p.id === id))?.title ?? "A project"; const add = (kind: string, text: string, project?: string) => E.push({ kind, text, project });
  if (o.projects !== n.projects) { n.projects.forEach((p) => { if (!o.projects.some((x) => x.id === p.id)) add("Added", `Added ${p.title}`, p.id); }); o.projects.forEach((p) => { if (!n.projects.some((x) => x.id === p.id)) add("Removed", `Removed ${p.title}`); }); n.projects.forEach((p) => { const q = o.projects.find((x) => x.id === p.id); if (q && (p.rev ?? 0) > (q.rev ?? 0)) add("Progress", `Read ${p.title} again`, p.id); else if (q && (p.rev ?? 0) < (q.rev ?? 0)) add("Progress", `Undid an update to ${p.title}`, p.id); else if (q && (p.title !== q.title || p.blurb !== q.blurb || p.category !== q.category || p.stack !== q.stack)) add("Edited", `Edited the details of ${p.title}`, p.id); else if (q && q.text !== p.text && q.answers !== p.answers) add("Edited", `Wrote the story of ${p.title}`, p.id); if (q && p.shots.length > q.shots.length) add("Edited", `Added screenshots to ${p.title}`, p.id); }); }
  if (o.folio !== n.folio) { n.folio.published.forEach((id) => { if (!o.folio.published.includes(id)) add("Published", `Published ${name(id)}`, id); }); o.folio.published.forEach((id) => { if (!n.folio.published.includes(id) && n.projects.some((p) => p.id === id)) add("Unpublished", `Took ${name(id)} offline`, id); }); if (o.folio.site !== n.folio.site) add(n.folio.site ? "Published" : "Unpublished", n.folio.site ? "Put the portfolio online" : "Took the portfolio offline"); }
  if (o.reports !== n.reports) n.reports.forEach((r) => { if (!o.reports.some((x) => x.id === r.id)) add("Report", `Made a ${FORMATS.find((f) => f.id === r.format)!.name.toLowerCase()} for ${name(r.projectId)}`, r.projectId); });
  if (o.drafts !== n.drafts && !n.projects.some((p) => o.projects.some((q) => q.id === p.id && q !== p))) Object.keys(n.drafts).forEach((k) => { const id = k.split(":")[0]; if (o.drafts[k] && o.drafts[k].text !== n.drafts[k].text) add("Edited", `Edited the text of ${name(id)}`, id); });
  if (o.track !== n.track) Object.entries(n.track).forEach(([id, t]) => { const q = o.track[id]; if (t.stage && q?.stage !== t.stage) add("Progress", `${name(id)} is now ${t.stage.toLowerCase()}`, id); t.tasks.forEach((x) => { if (x.done && q?.tasks.some((y) => y.id === x.id && !y.done)) add("Progress", `Finished a task on ${name(id)}: ${x.t}`, id); }); });
  if (o.profile !== n.profile && JSON.stringify(o.profile) !== JSON.stringify(n.profile)) add("Profile", "Updated your details");
  if (!E.length) return n; const d = today(); const local = (at: string) => { const x = new Date(at); return new Date(x.getTime() - x.getTimezoneOffset() * 60_000).toISOString().slice(0, 10); };
  const fresh = E.filter((e) => !["Edited", "Profile"].includes(e.kind) || !n.log.some((l) => l.text === e.text && local(l.at) === d)).map((e) => ({ ...e, id: newId(), at: new Date().toISOString() }));
  return fresh.length ? { ...n, log: [...fresh.reverse(), ...n.log].slice(0, 300) } : n;
}
/* Fixed data for the landing page preview. */
export function ExampleProvider({ children }: { children: React.ReactNode }) {
  const s = blank("Asha"); const v: Ctx = { ...s, projects: [EXAMPLE], reports: [{ id: "a", projectId: "example", format: "case", when: "example" }, { id: "b", projectId: "example", format: "technical", when: "example" }, { id: "c", projectId: "example", format: "readme", when: "example" }], ready: true, failed: false, handle: "", save: "saved", project: () => EXAMPLE, set: noop, toast: noop, toasts: [], addProject: () => "", updateProject: noop, removeProject: noop, addReport: noop, admin: false, mentor: false, inbox: { notes: [], views: {} }, changeNote: noop };
  return <C.Provider value={v}>{children}</C.Provider>;
}
export function StoreProvider({ children }: { children: React.ReactNode }) { return <SessionProvider refetchOnWindowFocus={false}><Inner>{children}</Inner></SessionProvider>; }
function Inner({ children }: { children: React.ReactNode }) {
  const { data, status } = useSession(); const user = data?.user as { uid?: string; name?: string } | undefined; const uid = user?.uid;
  const [s, setS] = useState<Saved>(() => blank()); const [loaded, setLoaded] = useState<string | null>(null); const [failed, setFailed] = useState(false); const [handle, setHandle] = useState(""); const [admin, setAdmin] = useState(false); const [mentor, setMentor] = useState(false); const [inbox, setInbox] = useState<Inbox>({ notes: [], views: {} }); const [save, setSave] = useState<SaveState>("saved");
  const [toasts, setT] = useState<{ id: number; m: string }[]>([]); const n = useRef(0); const last = useRef(""); const busy = useRef(false); const count = useRef(0); const latest = useRef(s); latest.current = s;
  const ready = status !== "loading" && !!uid && loaded === uid;
  const toast = useCallback((m: string) => { const id = ++n.current; setT((t) => [...t.slice(-2), { id, m }]); setTimeout(() => setT((t) => t.filter((x) => x.id !== id)), 4200); }, []);
  useEffect(() => {
    if (!uid) { setLoaded(null); return; } let on = true; setFailed(false);
    fetch("/api/workspace").then((r) => { if (!r.ok) throw 0; return r.json(); }).then((r) => { if (!on) return; const b = blank(user?.name); const v: Saved = r.state ? { ...b, ...r.state, folio: { ...b.folio, ...r.state.folio }, profile: { ...b.profile, ...r.state.profile, links: { ...b.profile.links, ...r.state.profile?.links }, show: { ...b.profile.show, ...r.state.profile?.show } } } : b; last.current = JSON.stringify(v); count.current = v.projects.length; setS(v); setHandle(r.handle); setAdmin(!!r.admin); setMentor(!!r.mentor); setLoaded(uid); }).catch(() => on && setFailed(true));
    return () => { on = false; };
  }, [uid]); // eslint-disable-line
  useEffect(() => { if (!ready) return; let on = true; fetch("/api/feedback").then((r) => (r.ok ? r.json() : null)).then((r) => { if (on && r) setInbox(r); }).catch(() => {}); return () => { on = false; }; }, [ready]);
  const push = useCallback(async () => {
    if (busy.current) return; busy.current = true;
    while (true) {
      const body = JSON.stringify(latest.current); if (body === last.current) { setSave("saved"); break; }
      try { const r = await fetch("/api/workspace", { method: "PUT", headers: { "Content-Type": "application/json" }, body }); if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Error(e.error); } last.current = body; }
      catch (e) { setSave("error"); toast((e as Error).message || "Your changes could not be saved"); break; }
    }
    busy.current = false;
  }, [toast]);
  useEffect(() => { if (!ready || JSON.stringify(s) === last.current) return; setSave("saving"); const urgent = count.current !== s.projects.length; count.current = s.projects.length; if (urgent) { push(); return; } const t = setTimeout(push, 600); return () => clearTimeout(t); }, [s, ready, push]);
  useEffect(() => { const f = (e: BeforeUnloadEvent) => { if (ready && JSON.stringify(latest.current) !== last.current) e.preventDefault(); }; window.addEventListener("beforeunload", f); return () => window.removeEventListener("beforeunload", f); }, [ready]);
  const set = useCallback<Ctx["set"]>((p) => setS((o) => record(o, { ...o, ...(typeof p === "function" ? p(o) : p) })), []);
  const changeNote: Ctx["changeNote"] = (id, p) => { const old = inbox; setInbox((i) => ({ ...i, notes: p ? i.notes.map((n) => (n.id === id ? { ...n, ...p } : n)) : i.notes.filter((n) => n.id !== id) })); fetch("/api/feedback", { method: p ? "PATCH" : "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, ...p }) }).then((r) => { if (!r.ok) throw 0; }).catch(() => { setInbox(old); toast("That change could not be saved"); }); };
  const projects = useMemo(() => s.projects.map((p) => live(p, s)), [s]);
  const addProject: Ctx["addProject"] = (p) => { const base = p.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "project"; let id = base, i = 2; while (s.projects.some((x) => x.id === id)) id = `${base}-${i++}`; set((o) => ({ projects: [{ ...p, id }, ...o.projects], folio: { ...o.folio, order: [...o.folio.order, id] } })); return id; };
  const updateProject: Ctx["updateProject"] = (id, u) => set((o) => ({ projects: o.projects.map((p) => (p.id === id ? { ...p, ...u } : p)) }));
  const removeProject: Ctx["removeProject"] = (id) => set((o) => ({ projects: o.projects.filter((p) => p.id !== id), reports: o.reports.filter((r) => r.projectId !== id), track: Object.fromEntries(Object.entries(o.track).filter(([k]) => k !== id)), drafts: Object.fromEntries(Object.entries(o.drafts).filter(([k]) => !k.startsWith(id + ":"))), folio: { ...o.folio, order: o.folio.order.filter((x) => x !== id), published: o.folio.published.filter((x) => x !== id), hidden: o.folio.hidden.filter((x) => x !== id) } }));
  const addReport: Ctx["addReport"] = (projectId, format) => set((o) => ({ reports: [{ id: `${projectId}-${format}`, projectId, format, when: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short" }) }, ...o.reports.filter((r) => !(r.projectId === projectId && r.format === format))] }));
  return <C.Provider value={{ ...s, projects, ready, failed, handle, save, project: (id) => projects.find((p) => p.id === id), set, toast, toasts, addProject, updateProject, removeProject, addReport, admin, mentor, inbox, changeNote }}><MotionConfig reducedMotion={s.reduce ? "always" : "user"}><div className={s.reduce ? "rm" : undefined}>{children}</div></MotionConfig></C.Provider>;
}
export const draftKey = (p: string, f: string) => `${p}:${f}`;
export function newDraft(p: Project, f: FormatId, tone: Tone): Draft {
  const t: Record<string, string> = {}; FORMATS.find((x) => x.id === f)!.sections.forEach((x) => (t[x.key] = p.text[x.key][tone]));
  return { tone, text: t, shots: f === "resume" || f === "readme" ? [] : p.shots.slice(0, 2), uploads: [] };
}
