"use client";
import clsx from "clsx";
import { useEffect, useRef, useState } from "react";
import { VAGUE } from "@/lib/analyze";
import { FORMATS, type Claim, type FormatId, type NKey, type Project } from "@/lib/data";
import type { Draft } from "@/lib/store";
import { useStore } from "@/lib/store";
import { Shot, shotName } from "./shots";
import { Arch } from "./arch";
import { linkOf } from "@/lib/entry";

/* Strong wording a person adds is flagged until they confirm it. */
function claimsFor(text: string, p: Project): Claim[] { const v = [...new Set(text.match(VAGUE) ?? [])].filter((x) => !p.claims.some((c) => c.phrases.includes(x))); return [...p.claims, ...v.map((x): Claim => ({ id: `v:${x.toLowerCase()}`, phrases: [x], status: "unverified", ex: [], why: "This is a strong claim and nothing in the project supports it yet." }))]; }
export function claimsIn(text: string, p: Project): Claim[] { return claimsFor(text, p).filter((c) => c.phrases.some((x) => text.includes(x))); }

export function Rich({ text, p, verify, onClaim }: { text: string; p: Project; verify?: boolean; onClaim?: (c: Claim) => void }) {
  if (!verify) return <>{text}</>;
  const map = new Map<string, Claim>(); claimsFor(text, p).forEach((c) => c.phrases.forEach((x) => map.set(x, c)));
  const keys = [...map.keys()].sort((a, b) => b.length - a.length).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!keys.length) return <>{text}</>;
  return <>{text.split(new RegExp(`(${keys.join("|")})`, "g")).map((s, i) => { const c = map.get(s); if (!c) return s; const cls = c.status === "verified" ? "mk" : c.status === "partial" ? "part" : "gap"; return onClaim ? <button key={i} type="button" className={clsx(cls, "inline text-left")} title={c.status === "verified" ? "Verified" : "Needs evidence"} onClick={() => onClaim(c)}>{s}</button> : <span key={i} className={cls}>{s}</span>; })}</>;
}

export function Doc({ p, format, draft, verify, onClaim, active }: { p: Project; format: FormatId; draft: Draft; verify?: boolean; onClaim?: (c: Claim) => void; active?: NKey }) {
  const { folio, handle } = useStore();
  const all = FORMATS.find((x) => x.id === format)!; const f = { ...all, sections: all.sections.filter((s, i) => i === 0 || (draft.text[s.key] ?? "").trim()) }; const has = (k: NKey) => f.sections.some((s) => s.key === k);
  const R = ({ k }: { k: NKey }) => <Rich text={draft.text[k] ?? ""} p={p} verify={verify} onClaim={onClaim} />;
  const act = (k: NKey) => (active === k ? "outline outline-2 outline-offset-8 outline-blueprint" : "");
  const List = ({ k, cls }: { k: NKey; cls?: string }) => <ul className={cls}>{(draft.text[k] ?? "").split("\n").filter(Boolean).map((b, i) => <li key={i} className="pl-5 relative before:content-['–'] before:absolute before:left-0"><Rich text={b} p={p} verify={verify} onClaim={onClaim} /></li>)}</ul>;
  const figs = <>{draft.shots.map((s) => <figure key={s}><div className="border border-ink"><Shot id={s} /></div><figcaption className="text-[12px] text-mute mt-1.5">{shotName(s)}</figcaption></figure>)}</>;

  if (format === "resume") { const link = linkOf(p, folio.site && handle && typeof location !== "undefined" && location.protocol === "https:" ? `${location.origin}/p/${handle}/${p.id}` : ""); return <div className="bg-white px-14 py-12 min-h-[520px] text-[15px] leading-[1.45] font-serif text-[#14171a]">
    <p className="font-sans text-[12px] text-mute mb-6">How it reads on a resume. Your name, education and other sections go around it.</p><h2 className="text-[17px] font-semibold border-b border-[#14171a] pb-[2px] mb-3 tracking-[.04em] uppercase">Projects</h2>
    <div className="flex justify-between gap-6 items-baseline"><p className="min-w-0"><b>{p.title}</b>{p.stack.length > 0 && <> | <i>{p.stack.slice(0, 5).join(", ")}</i></>}</p><span className="whitespace-nowrap">{p.year}</span></div>{link && <p className="text-[13.5px] underline underline-offset-2 break-all">{link.replace(/^https?:\/\//, "")}</p>}{p.role && <p className="text-[14px] text-[#3a3f43]">{p.role}</p>}{(draft.text.summary ?? "").trim() && <p className={clsx("mt-1 italic", act("summary"))}><R k="summary" /></p>}
    <ul className={clsx("list-disc pl-[22px] mt-1.5 space-y-[3px]", act("bullets"))}>{(draft.text.bullets ?? "").split("\n").filter((b) => b.trim()).map((b, i) => <li key={i}><Rich text={b.replace(/^[-•*]\s*/, "")} p={p} verify={verify} onClaim={onClaim} /></li>)}</ul></div>; }

  if (format === "deck") return <div className="space-y-5">{f.sections.map((s, i) => <div key={s.key} className={clsx("relative aspect-[16/9] border border-ink p-10 overflow-hidden flex flex-col", i === 0 ? "text-white" : i % 2 ? "bg-white" : "bg-sheet", act(s.key))} style={i === 0 ? { background: p.tint } : undefined}>
    {i === 0 ? <div className="grid grid-cols-2 gap-8 h-full items-center"><div><div className="display text-[58px]">{p.title}</div><p className="mt-5 text-[17px]"><R k={s.key} /></p></div>{draft.shots[0] && <div className="border border-white/60"><Shot id={draft.shots[0]} /></div>}</div>
      : s.key === "engineering" ? <><h2 className="head text-[32px]">{s.label}</h2><div className="flex-1 min-h-0 my-2 [&_svg]:max-h-[225px]"><Arch a={p.analysis} still /></div><p className="text-[14px]"><R k={s.key} /></p></>
        : <div className={clsx("grid gap-8 h-full", draft.shots[i - 1] && "grid-cols-[1.1fr_1fr]")}><div><h2 className="head text-[32px] text-mute">{s.label}</h2><p className="head text-[27px] leading-[1.2]! mt-5"><R k={s.key} /></p></div>{draft.shots[i - 1] && <div className="border border-ink self-center"><Shot id={draft.shots[i - 1]} /></div>}</div>}
    <span className={clsx("absolute right-5 bottom-3 font-mono text-[11px]", i === 0 ? "" : "text-mute")}>{i + 1} / {f.sections.length}</span></div>)}</div>;

  if (format === "readme") return <div className="bg-white p-12 min-h-[900px] text-[15px]"><div className="font-mono text-[12px] text-mute border-b border-rule pb-3 mb-6">README.md</div><h1 className="text-[32px] font-semibold border-b border-rule pb-2">{p.title}</h1><p className={clsx("mt-4", act("summary"))}><R k="summary" /></p>{draft.shots.length > 0 && <div className="mt-5 grid gap-4">{figs}</div>}
    {p.analysis.tech.length > 0 && <><h2 className="text-[22px] font-semibold border-b border-rule pb-1 mt-8">Built with</h2><ul className="list-disc pl-6 mt-3">{p.analysis.tech.slice(0, 6).map((t) => <li key={t.name}><b>{t.name}</b>{t.ver ? ` ${t.ver}` : ""}: {t.role}</li>)}</ul></>}
    {has("engineering") && <><h2 className="text-[22px] font-semibold border-b border-rule pb-1 mt-8">How it works</h2><p className={clsx("mt-3", act("engineering"))}><R k="engineering" /></p></>}{has("bullets") && <><h2 className="text-[22px] font-semibold border-b border-rule pb-1 mt-8">Highlights</h2><div className={clsx("mt-3", act("bullets"))}><List k="bullets" cls="space-y-1" /></div></>}{has("outcome") && <><h2 className="text-[22px] font-semibold border-b border-rule pb-1 mt-8">Status</h2><p className={clsx("mt-3", act("outcome"))}><R k="outcome" /></p></>}</div>;

  if (format === "technical") return <div className="bg-white p-14 min-h-[900px] text-[14.5px]"><div className="flex justify-between font-mono text-[12px] text-mute border-b-2 border-ink pb-3"><span>Technical report</span><span>{p.year}</span></div><h1 className="display text-[54px] mt-8">{p.title}</h1>
    {f.sections.map((s, i) => <section key={s.key} className={clsx("mt-8 grid grid-cols-[150px_1fr] gap-6", act(s.key))}><h2 className="head text-[18px]"><span className="font-mono text-[12px] mr-2">{i + 1}</span>{s.label}</h2><div><p><R k={s.key} /></p>{s.key === "engineering" && p.analysis.nodes.length > 1 && <div className="mt-5 border border-rule p-3"><Arch a={p.analysis} still /></div>}</div></section>)}
    {p.analysis.quality.length > 0 && <section className="mt-8 grid grid-cols-[150px_1fr] gap-6"><h2 className="head text-[18px]"><span className="font-mono text-[12px] mr-2">{f.sections.length + 1}</span>Findings</h2><table className="w-full text-[13px]"><tbody>{p.analysis.quality.map((q) => <tr key={q.title} className="border-t border-rule align-top"><td className="py-2 pr-3">{q.title}</td><td className="py-2 font-mono text-[11px] whitespace-nowrap">{q.ex ? `Ex. ${q.ex}` : ""}</td></tr>)}</tbody></table></section>}
    {draft.shots.length > 0 && <div className="mt-8 ml-[174px] grid grid-cols-2 gap-4">{figs}</div>}</div>;

  if (format === "overview") return <div className="bg-white p-14 min-h-[900px]"><h1 className="display text-[68px]">{p.title}</h1><p className={clsx("head text-[25px] leading-[1.25]! mt-5 max-w-[24em]", act("summary"))}><R k="summary" /></p><div className="grid grid-cols-2 gap-5 mt-8">{figs}</div><div className="grid grid-cols-2 gap-8 mt-8">{f.sections.slice(1).map((s) => <section key={s.key} className={act(s.key)}><h2 className="head text-[18px] border-t-2 border-ink pt-2">{s.label}</h2><p className="mt-2"><R k={s.key} /></p></section>)}</div><dl className="mt-10 grid grid-cols-4 border-t border-rule">{p.analysis.facts.map(([k, v]) => <div key={k} className="pt-3"><dt className="text-[12px] text-mute">{k}</dt><dd className="head text-[18px]">{v}</dd></div>)}</dl></div>;

  return <div className="bg-white pb-14 min-h-[900px] font-serif text-[18px] leading-[1.55]"><div className="px-14 pt-12 pb-10 text-white" style={{ background: p.tint }}><div className="font-sans text-[13px]">{[p.role, p.year].filter(Boolean).join(", ")}</div><h1 className="text-[64px] leading-[1] tracking-[-.03em] mt-3">{p.title}</h1><p className={clsx("text-[22px] leading-[1.35] mt-5 max-w-[26em]", act("summary"))}>{verify && claimsIn(draft.text.summary ?? "", p).some((c) => c.status !== "verified") ? <span className="bg-white text-ink"><R k="summary" /></span> : <R k="summary" />}</p></div>
    <div className="px-14">{f.sections.slice(1).map((s, i) => <section key={s.key} className={clsx("mt-9", act(s.key))}><h2 className="italic text-[27px] leading-tight">{s.label}</h2><p className="mt-2 max-w-[34em]"><R k={s.key} /></p>{i === 0 && draft.shots.length > 0 && <div className="mt-6 grid gap-5 font-sans">{figs}</div>}{s.key === "engineering" && p.analysis.nodes.length > 1 && <div className="mt-5 border border-rule p-3"><Arch a={p.analysis} still /></div>}</section>)}</div></div>;
}

export function Fit({ base = 720, children, className, crop }: { base?: number; children: React.ReactNode; className?: string; crop?: boolean }) {
  const o = useRef<HTMLDivElement>(null), n = useRef<HTMLDivElement>(null); const [s, set] = useState({ k: 0, h: 0 });
  useEffect(() => { const f = () => { if (o.current && n.current) set({ k: o.current.clientWidth / base, h: n.current.offsetHeight }); }; const ro = new ResizeObserver(f); ro.observe(o.current!); ro.observe(n.current!); return () => ro.disconnect(); }, [base]);
  return <div ref={o} className={clsx("relative overflow-hidden", className)} style={crop ? undefined : { height: s.h * s.k || undefined }}><div ref={n} style={{ width: base, transform: `scale(${s.k})`, transformOrigin: "0 0", opacity: s.k ? 1 : 0 }} className="absolute left-0 top-0">{children}</div></div>;
}
export function toMarkdown(p: Project, format: FormatId, d: Draft) {
  const f = FORMATS.find((x) => x.id === format)!;
  const secs = f.sections.filter((s) => (d.text[s.key] ?? "").trim());
  return `# ${p.title}\n\n` + secs.map((s) => `## ${s.label}\n\n${s.key === "bullets" ? (d.text[s.key] ?? "").split("\n").map((b) => `- ${b}`).join("\n") : d.text[s.key]}`).join("\n\n") + `\n\n---\n${p.stack.join(", ")}\n`;
}
