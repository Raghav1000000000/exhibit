import type { Project } from "./data";
export const DATA_IMG = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
/* The text a visitor sees: the person's edited case study, else the generated text. */
export function resolve(p: Project, drafts: Record<string, { text: Record<string, string> }>): Project {
  const d = drafts[`${p.id}:case`]?.text; if (!d) return p;
  const text = { ...p.text }; for (const k of ["summary", "problem", "approach", "engineering", "outcome"] as const) if (typeof d[k] === "string") text[k] = { ...text[k], plain: d[k] };
  return { ...p, text };
}
/* Findings, evidence and file names never leave the workspace. */
export function strip(p: Project): Project { const a = p.analysis; return { ...p, shots: p.shots.filter((s) => DATA_IMG.test(s)), tint: /^#[0-9a-f]{6}$/i.test(p.tint) ? p.tint : "#245C54", claims: [], origin: undefined, own: undefined, ownStack: undefined, rev: undefined, answers: undefined, base: undefined, analysis: { ...a, review: undefined, insights: [], quality: [], exhibits: [], files: [], flows: [], features: [], nodes: a.nodes.map((n) => ({ ...n, detail: "", ex: undefined })), tech: a.tech.map((t) => ({ ...t, ex: undefined })) } }; }
