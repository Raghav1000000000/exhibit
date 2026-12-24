"use client";
import { useMemo, useState } from "react";
import clsx from "clsx";
import { ChevronDown } from "lucide-react";
import type { Project, ReviewArea, ReviewCheck, ReviewLevel } from "@/lib/data";
import { AREAS, reviewHtml, reviewMarkdown } from "@/lib/review";
import { Btn, ExTag, Menu } from "@/components/ui";

const LV: Record<ReviewLevel, { word: string; cls: string; plural: string }> = {
  fix: { word: "Fix", plural: "to fix", cls: "bg-alert text-white border-alert" },
  missing: { word: "Missing", plural: "missing", cls: "border-alert text-alert" },
  improve: { word: "Improve", plural: "to improve", cls: "border-blueprint text-blueprint" },
  good: { word: "Done well", plural: "done well", cls: "border-ok text-ok" },
};
const Tag = ({ l }: { l: ReviewLevel }) => <span className={clsx("inline-block shrink-0 px-1.5 text-[12px] font-medium border align-[1px]", LV[l].cls)}>{LV[l].word}</span>;

function save(name: string, text: string, type: string) { const u = URL.createObjectURL(new Blob([text], { type })); const a = document.createElement("a"); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000); }

function Item({ c, open, onToggle, ex, onEx, term }: { c: ReviewCheck; open: boolean; onToggle: () => void; ex: string; onEx: (id?: string) => void; term?: string }) {
  return <li id={c.id} className="border-b border-rule">
    <button type="button" aria-expanded={open} onClick={onToggle} className="w-full grid grid-cols-[auto_1fr_auto] gap-3 items-start py-3.5 text-left hover:bg-sheet">
      <Tag l={c.level} /><span><span className="font-semibold text-[16px]">{c.title}</span>{c.effort && c.level !== "good" && <span className="ml-2 text-[13px] text-mute whitespace-nowrap">{c.effort}</span>}</span>
      <ChevronDown size={18} className={clsx("mt-1 text-mute transition-transform", open && "rotate-180")} aria-hidden />
    </button>
    {open && <div className="pb-5 pl-0 sm:pl-[72px] grid gap-3 max-w-[70ch]">
      <div><h4 className="text-[13px] text-mute">What we found</h4><p className="text-[15px] mt-0.5">{c.found}</p></div>
      <div><h4 className="text-[13px] text-mute">Why it matters</h4><p className="text-[15px] mt-0.5 text-graphite">{c.why}</p></div>
      {c.how.length > 0 && <div><h4 className="text-[13px] text-mute">How to fix it</h4><ol className="list-decimal pl-5 mt-1 grid gap-1 text-[15px]">{c.how.map((h) => <li key={h}>{h}</li>)}</ol></div>}
      {term && <p className="text-[14px] border-l-2 border-mark pl-3"><b>{c.learn}:</b> {term}</p>}
      <div className="flex flex-wrap items-center gap-3">{c.ex && <span className="flex items-center gap-2 text-[13px] text-mute">Evidence <ExTag id={c.ex} on={c.ex === ex} onClick={() => onEx(c.ex)} /></span>}{c.files && c.files.length > 1 && <span className="mono text-[12px] text-mute break-all">{c.files.slice(0, 6).join(" · ")}{c.files.length > 6 ? ` · ${c.files.length - 6} more` : ""}</span>}</div>
    </div>}
  </li>;
}

export function TechReview({ p, ex, onEx, onUpdate }: { p: Project; ex: string; onEx: (id?: string) => void; onUpdate: () => void }) {
  const r = p.analysis.review;
  const [lv, setLv] = useState<ReviewLevel | "all">("all"); const [area, setArea] = useState<ReviewArea | "all">("all"); const [open, setOpen] = useState<string[]>([]);
  const gloss = useMemo(() => new Map(r?.glossary ?? []), [r]);
  if (!r) return <div className="py-10 max-w-[56ch]"><p className="head text-[24px]">No tech review yet.</p><p className="text-graphite mt-2">The tech review reads the code for errors, security gaps, slow spots, request flows and missing pieces. It needs the project's code: projects imported from GitHub or a ZIP get one when they are read. This project was read before the review existed, or has no code.</p><div className="mt-5"><Btn small kind="primary" onClick={onUpdate}>Read the project again</Btn></div></div>;
  const n = (l: ReviewLevel) => r.checks.filter((c) => c.level === l).length;
  const shown = r.checks.filter((c) => (lv === "all" || c.level === lv) && (area === "all" || c.area === area));
  const top = r.checks.filter((c) => c.level === "fix" || c.level === "missing").slice(0, 3);
  const toggle = (id: string) => setOpen((o) => (o.includes(id) ? o.filter((x) => x !== id) : [...o, id]));
  const md = () => reviewMarkdown(p.title, r, p.analysis.exhibits); const file = p.title.replace(/[^\w-]+/g, "-").replace(/^-|-$/g, "") || "project";
  return <div>
    <div className="flex flex-wrap items-start justify-between gap-4">
      <p className="head text-[clamp(22px,2.4vw,30px)] max-w-[30em]">{n("fix") + n("missing") ? `${n("fix")} to fix, ${n("missing")} missing and ${n("improve")} to improve.` : n("improve") ? `Nothing urgent. ${n("improve")} things to improve.` : "Nothing to fix was found."}<span className="text-mute"> {n("good")} done well.</span></p>
      <Menu label="Download">{(close) => <><button type="button" className="block w-full text-left px-3 py-2.5 text-[14px] border-b border-rule hover:bg-mark" onClick={() => { save(`${file}-tech-review.md`, md(), "text/markdown"); close(); }}>Technical document (Markdown)</button><button type="button" className="block w-full text-left px-3 py-2.5 text-[14px] hover:bg-mark" onClick={() => { save(`${file}-tech-review.html`, reviewHtml(md(), `${p.title}: technical review`), "text/html"); close(); }}>Printable page (open, then Print to PDF)</button></>}</Menu>
    </div>
    <p className="mt-2 text-[13px] text-mute">Based on the project's files ({r.scope}); nothing was run.{r.partial && " Only part of the project was read, so some checks may be incomplete."} Private to you.</p>

    {top.length > 0 && <div className="mt-7 border-t border-ink pt-4"><h2 className="head text-[20px]">Start here</h2><ol className="mt-2 grid gap-1.5">{top.map((c, i) => <li key={c.id}><button type="button" className="text-left" onClick={() => { setLv("all"); setArea("all"); setOpen((o) => [...new Set([...o, c.id])]); setTimeout(() => document.getElementById(c.id)?.scrollIntoView({ behavior: "smooth", block: "center" }), 50); }}><span className="mono text-mute mr-2">{i + 1}</span><Tag l={c.level} /> <span className="ml-1 underline decoration-rule underline-offset-4">{c.title}</span><span className="text-[13px] text-mute ml-2">{c.area}</span></button></li>)}</ol></div>}

    <div className="mt-8 flex flex-wrap items-center gap-2" role="group" aria-label="Show findings">
      {(["all", "fix", "missing", "improve", "good"] as const).map((k) => <button key={k} type="button" aria-pressed={lv === k} onClick={() => setLv(k)} className={clsx("px-3 py-1.5 text-[14px] border", lv === k ? "bg-ink text-sheet border-ink" : "border-rule hover:border-ink")}>{k === "all" ? `All ${r.checks.length}` : `${LV[k].word} ${n(k)}`}</button>)}
      <select aria-label="Area" className="field !w-auto !py-1.5 text-[14px] ml-auto" value={area} onChange={(e) => setArea(e.target.value as ReviewArea | "all")}><option value="all">Every area</option>{AREAS.filter((a) => r.checks.some((c) => c.area === a)).map((a) => <option key={a} value={a}>{a}</option>)}</select>
    </div>

    {AREAS.map((a) => { const L = shown.filter((c) => c.area === a); if (!L.length) return null; return <section key={a} className="mt-7"><h2 className="head text-[20px] border-b border-ink pb-2">{a}</h2><ul>{L.map((c) => <Item key={c.id} c={c} open={open.includes(c.id)} onToggle={() => toggle(c.id)} ex={ex} onEx={onEx} term={c.learn ? gloss.get(c.learn) : undefined} />)}</ul></section>; })}
    {!shown.length && <p className="py-8 text-mute">Nothing matches these filters.</p>}

    {r.flows.length > 0 && <section className="mt-10"><h2 className="head text-[20px] border-b border-ink pb-2">How requests flow</h2><p className="text-[14px] text-mute mt-2 mb-3">Each route found in the code, where it is called from, the data it touches and the safety checks seen in it.</p>
      <div className="overflow-x-auto thin"><table className="w-full text-[14px] min-w-[640px]"><thead><tr className="text-left text-[13px] text-mute border-b border-ink"><th className="font-normal py-2 pr-3">Request</th><th className="font-normal pr-3">Called from</th><th className="font-normal pr-3">Data</th><th className="font-normal pr-3">Sign-in</th><th className="font-normal pr-3">Validation</th><th className="font-normal pr-3">Errors</th><th className="font-normal">Code</th></tr></thead>
        <tbody>{r.flows.map((f) => <tr key={f.file + f.method + f.path} className="border-b border-rule align-top"><td className="py-2.5 pr-3"><span className="mono">{f.method}</span> <span className="font-semibold break-all">{f.path}</span><span className="block mono text-[12px] text-mute break-all">{f.file}</span></td><td className="py-2.5 pr-3 mono text-[12px] break-all">{f.callers.join(", ") || <span className="text-mute">not found</span>}</td><td className="py-2.5 pr-3">{f.data.join(", ") || <span className="text-mute">none seen</span>}</td>{([f.guards.signIn, f.guards.validation, f.guards.errors] as boolean[]).map((g, i) => <td key={i} className={clsx("py-2.5 pr-3", g ? "text-ok" : "text-alert")}>{g ? "Yes" : "No"}</td>)}<td className="py-2.5">{f.ex && <ExTag id={f.ex} on={f.ex === ex} onClick={() => onEx(f.ex)} />}</td></tr>)}</tbody></table></div></section>}

    {r.glossary.length > 0 && <section className="mt-10"><h2 className="head text-[20px] border-b border-ink pb-2">Terms used</h2><dl className="mt-3 grid gap-3">{r.glossary.map(([k, v]) => <div key={k} className="grid sm:grid-cols-[220px_1fr] gap-1 sm:gap-4"><dt className="font-semibold">{k}</dt><dd className="text-graphite text-[15px]">{v}</dd></div>)}</dl></section>}
  </div>;
}
