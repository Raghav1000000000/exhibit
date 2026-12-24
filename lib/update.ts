import { aCat } from "./analyze";
import { applyAnswers } from "./story";
import type { NKey, Project, Tone } from "./data";
import type { Draft } from "./store";

type Drafts = Record<string, Draft>; type Noted = Record<string, boolean>;
const KEYS: NKey[] = ["summary", "problem", "approach", "engineering", "outcome", "bullets"]; const TONES: Tone[] = ["plain", "confident", "technical"];
/* Every wording Exhibit itself could have produced for a section. Anything else was written by the person. */
const shorter = (k: NKey, b: string) => (k === "bullets" ? b.split("\n").slice(0, 2).join("\n") : b.split(/(?<=[.?!])\s/)[0]);
const longer = (k: NKey, b: string, more: string) => [b, more].filter(Boolean).join(k === "bullets" ? "\n" : " ");
const origin = (p: Project, k: NKey, t: string): ((q: Project) => string) | null => {
  for (const tone of TONES) { const b = p.text[k][tone]; if (t === b) return (q) => q.text[k][tone]; if (b && t === shorter(k, b)) return (q) => shorter(k, q.text[k][tone]); if (p.text[k].more && t === longer(k, b, p.text[k].more)) return (q) => longer(k, q.text[k][tone], q.text[k].more); }
  return null;
};
export interface Section { key: string; format: string; section: NKey; state: "refreshed" | "kept" }
export function mergeDrafts(old: Project, next: Project, drafts: Drafts): { drafts: Drafts; sections: Section[] } {
  const out = { ...drafts }, sections: Section[] = [];
  for (const [key, d] of Object.entries(drafts)) {
    if (key.slice(0, key.lastIndexOf(":")) !== old.id) continue; const format = key.slice(key.lastIndexOf(":") + 1); const text = { ...d.text };
    for (const k of KEYS) { const t = text[k]; if (typeof t !== "string") continue; const same = TONES.includes(d.tone) && t === old.text[k][d.tone] ? (q: Project) => q.text[k][d.tone] : origin(old, k, t); if (same) { const n = same(next); if (n !== t) { text[k] = n; sections.push({ key, format, section: k, state: "refreshed" }); } } else if (t !== next.text[k][d.tone]) sections.push({ key, format, section: k, state: "kept" }); }
    out[key] = { ...d, text };
  }
  return { drafts: out, sections };
}
export interface Diff { added: string[]; removed: string[]; facts: [string, string, string][]; features: string[]; lostFeatures: string[]; risks: string[]; solved: string[]; files: [number, number]; stranger: boolean }
export interface Update { project: Project; drafts: Drafts; noted: Noted; diff: Diff; sections: Section[]; unsupported: string[] }
/* Puts a fresh reading under an existing project. The person's words, screens, colour, address and choices stay. */
export function reread(old: Project, fresh: Omit<Project, "id">, drafts: Drafts, noted: Noted): Update {
  let next: Project = { ...fresh, id: old.id, title: old.title, short: old.short, category: old.category, tint: old.tint, year: old.year, role: old.role, shots: old.shots, own: old.own, ownStack: old.ownStack, stack: old.ownStack ?? fresh.stack, rev: (old.rev ?? 0) + 1 };
  if (old.answers && old.base) next = applyAnswers(next, old.answers); else if (old.answers) next.answers = old.answers;
  const m = mergeDrafts(old, next, drafts);
  /* A statement that used to have evidence, still stands in kept text, and no longer does. */
  const written = Object.entries(m.drafts).filter(([k]) => k.startsWith(old.id + ":")).flatMap(([, d]) => Object.values(d.text)).join("\n"); const known = new Set(next.claims.flatMap((c) => c.phrases)); let n = next.claims.length;
  const lost = old.claims.filter((c) => c.phrases.some((x) => !known.has(x) && written.includes(x))); next.claims = [...next.claims, ...lost.map((c) => ({ ...c, id: `c${++n}`, phrases: c.phrases.filter((x) => !known.has(x)), status: "unverified" as const, ex: [], why: "This was true of an earlier version. The latest files do not show it.", softer: undefined }))];
  const kept: Noted = Object.fromEntries(Object.entries(noted).filter(([k]) => !k.startsWith(old.id + ":"))); for (const c of old.claims) if (noted[`${old.id}:${c.id}`]) { const same = next.claims.find((x) => x.phrases[0] === c.phrases[0]); if (same && !lost.some((l) => l.id === c.id)) kept[`${old.id}:${same.id}`] = true; }
  const t0 = old.analysis.tech.map((t) => t.name), t1 = next.analysis.tech.map((t) => t.name), f0 = old.analysis.features.map((f) => f.title), f1 = next.analysis.features.map((f) => f.title), r = (p: Project) => p.analysis.quality.filter((q) => q.kind !== "good").map((q) => q.title); const r0 = r(old), r1 = r(next);
  const a = Object.fromEntries(old.analysis.facts), b = Object.fromEntries(next.analysis.facts); const facts = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => a[k] !== b[k]).map((k): [string, string, string] => [k, a[k] ?? "none", b[k] ?? "none"]);
  const F0 = new Set(old.analysis.files), over = next.analysis.files.filter((f) => F0.has(f)).length; const stranger = F0.size > 5 && next.analysis.files.length > 5 && over / Math.min(F0.size, next.analysis.files.length) < 0.1 && t0.filter((x) => t1.includes(x)).length < Math.min(2, t0.length);
  return { project: next, drafts: m.drafts, noted: kept, sections: m.sections, unsupported: lost.flatMap((c) => c.phrases.filter((x) => written.includes(x))), diff: { added: t1.filter((x) => !t0.includes(x)), removed: t0.filter((x) => !t1.includes(x)), facts, features: f1.filter((x) => !f0.includes(x)), lostFeatures: f0.filter((x) => !f1.includes(x)), risks: r1.filter((x) => !r0.includes(x)), solved: r0.filter((x) => !r1.includes(x)), files: [F0.size, next.analysis.files.length], stranger } };
}
export interface Details { title: string; category: string; blurb: string; role: string; year: string; stack: string[] }
/* Editing the basics rewrites only sentences Exhibit produced. */
export function redetail(old: Project, v: Details, drafts: Drafts): { project: Project; drafts: Drafts } {
  const title = v.title.trim() || old.title, blurb = v.blurb.trim(); const stack = v.stack.filter(Boolean).slice(0, 12); const swap = (s: string) => { let t = s; if (v.category !== old.category) t = t.replaceAll(aCat(old.category), aCat(v.category)); if (title !== old.title && old.title.length > 2) t = t.replace(new RegExp(`(?<![\\w-])${old.title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w-])`, "g"), () => title); return t; };
  const text = Object.fromEntries(KEYS.map((k) => [k, Object.fromEntries(Object.entries(old.text[k]).map(([t, s]) => [t, swap(s)]))])) as Project["text"]; const blurbNew = blurb !== old.blurb; if (blurbNew) { const line = blurb; text.summary = { ...text.summary, plain: line, confident: line, technical: line }; }
  const same = stack.join("|") === old.stack.join("|");
  const next: Project = { ...old, title, short: title.length > 18 ? title.slice(0, 17) + "…" : title, category: v.category, blurb, role: v.role.trim(), year: v.year.trim().slice(0, 20), stack, ownStack: same ? old.ownStack : stack, text, analysis: blurbNew ? { ...old.analysis, purpose: blurb } : old.analysis, own: blurbNew ? { blurb, problem: old.own?.problem ?? old.text.problem.plain, decision: old.own?.decision ?? old.text.approach.plain } : old.own };
  return { project: next, drafts: mergeDrafts(old, next, drafts).drafts };
}
