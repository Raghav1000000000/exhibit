import type { Project } from "./data";
import type { Draft } from "./store";
import { href } from "./profile";

/* How a project is written in the Projects section of a resume:
   Name | technology                                   year
   One optional line on what it is
   - Verb, what you did, how, and the result. Three or four of these. */
const VERBS = /^(?:Built|Designed|Developed|Created|Implemented|Wrote|Led|Shipped|Launched|Delivered|Reduced|Cut|Improved|Increased|Automated|Trained|Deployed|Migrated|Refactored|Integrated|Optimi[sz]ed|Programmed|Engineered|Architected|Added|Made|Set up|Tested|Analy[sz]ed|Modelled|Modeled|Prototyped|Researched|Published|Maintained|Fixed|Replaced|Scaled|Secured|Configured|Containeri[sz]ed|Wired|Mapped|Defined|Documented|Ran|Collected|Cleaned|Visuali[sz]ed|Simulated|Soldered|Assembled|Mentored|Coordinated|Organi[sz]ed|Taught|Won|Earned|Reached|Served|Handled|Supported|Enabled|Converted|Rebuilt|Redesigned|Introduced|Created|Produced|Composed|Evaluated|Benchmarked|Profiled|Debugged|Identified|Detected|Classified|Predicted|Generated|Scraped|Parsed|Indexed|Cached|Streamed|Synced|Exposed|Hosted|Owned|Planned|Specified|Validated|Verified|Measured|Achieved)\b/;
export interface Hint { k: string; t: string }
export function lineHints(b: string, p: Project): Hint[] {
  const t = b.trim(), H: Hint[] = [], w = t.split(/\s+/).filter(Boolean).length; if (!t) return [];
  if (/^(?:I|My|We|Our)\b/.test(t)) H.push({ k: "i", t: "Start with the verb, not “I” or “We”." }); else if (!VERBS.test(t)) H.push({ k: "verb", t: "Start with a past-tense verb, such as Built or Reduced." });
  if (w > 28) H.push({ k: "long", t: `${w} words. Keep it under about 25.` }); else if (w < 5) H.push({ k: "short", t: "Too short to say what you did." });
  if (/\.$/.test(t)) H.push({ k: "dot", t: "Resume lines usually have no full stop." });
  if (!/\d/.test(t) && !/\b(?:so that|which|to (?:let|help|make|cut|reduce|keep|show|stop))\b/i.test(t)) H.push({ k: "why", t: "Add the result: a number, or what it made possible." });
  if (/\b(?:responsible for|worked on|helped (?:with|to)|various|several|etc)\b/i.test(t)) H.push({ k: "vague", t: "Say exactly what you did." });
  void p; return H;
}
export function entryHints(d: Draft, p: Project): Hint[] {
  const L = (d.text.bullets ?? "").split("\n").map((x) => x.trim()).filter(Boolean), H: Hint[] = [];
  if (!L.length) H.push({ k: "none", t: "Add three or four lines." }); else if (L.length < 3) H.push({ k: "few", t: `${L.length} ${L.length === 1 ? "line" : "lines"}. Three or four is usual.` }); else if (L.length > 5) H.push({ k: "many", t: `${L.length} lines. Keep the best four.` });
  if (!L.some((x) => /\d/.test(x))) H.push({ k: "num", t: "No line has a number. Add one you can back up." }); if (!p.stack.length) H.push({ k: "stack", t: "No technology is listed. Add it in Edit details." });
  const first: Record<string, number> = {}; L.forEach((x) => { const v = x.split(/\s+/)[0]; first[v] = (first[v] ?? 0) + 1; }); Object.entries(first).forEach(([v, n]) => { if (n > 1) H.push({ k: `rep${v}`, t: `${n} lines start with “${v}”. Vary the verbs.` }); });
  return H;
}
/* Sentences the person wrote in Write the story, offered as starting points. */
export function fromStory(p: Project): string[] {
  const a = p.answers ?? {}; return ["works", "number", "hard", "part", ...Object.keys(a).filter((k) => k.startsWith("choice:"))].map((k) => (a[k] ?? "").trim()).filter((x) => x.split(/\s+/).length >= 4).map((x) => x.replace(/\.$/, ""));
}
export const linkOf = (p: Project, site: string) => (p.origin?.kind === "github" && p.origin.ref ? href(p.origin.ref.replace(/^(?!https?:)(?!github\.com)/i, "github.com/")) : "") || site;
const lines = (d: Draft) => (d.text.bullets ?? "").split("\n").map((x) => x.trim().replace(/^[-•*]\s*/, "")).filter(Boolean);
export function asText(p: Project, d: Draft, link: string) {
  return [[p.title, p.stack.slice(0, 5).join(", "), p.year].filter(Boolean).join(" | "), link.replace(/^https?:\/\//, ""), p.role, d.text.summary?.trim(), ...lines(d).map((b) => `• ${b}`)].filter(Boolean).join("\n");
}
const tex = (s: string) => s.replace(/\\/g, "\\textbackslash{}").replace(/([&%$#_{}])/g, "\\$1").replace(/~/g, "\\textasciitilde{}").replace(/\^/g, "\\textasciicircum{}");
/* The project block used by the common LaTeX resume templates. */
export function asLatex(p: Project, d: Draft, link: string) {
  const head = `\\textbf{${tex(p.title)}}${p.stack.length ? ` $|$ \\emph{${tex(p.stack.slice(0, 5).join(", "))}}` : ""}${link ? ` $|$ \\href{${link.replace(/[%#]/g, "\\$&")}}{\\underline{${tex(link.replace(/^https?:\/\//, ""))}}}` : ""}`; const B = [d.text.summary?.trim(), ...lines(d)].filter(Boolean) as string[];
  return `\\resumeProjectHeading\n  {${head}}{${tex(p.year)}}\n  \\resumeItemListStart\n${B.map((b) => `    \\resumeItem{${tex(b)}}`).join("\n")}\n  \\resumeItemListEnd`;
}
