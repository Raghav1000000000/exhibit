"use client";
import Link from "next/link";
import { useState } from "react";
import { motion } from "framer-motion";
import clsx from "clsx";
import { useStore } from "@/lib/store";
import type { Tone } from "@/lib/data";
import { Btn, EASE, Switch } from "@/components/ui";
import { Account } from "@/components/auth";
import { PageHead } from "./shell";

export function Insights() {
  const { projects, plan, set } = useStore(); const P = projects.slice(0, 6); const [pick, setPick] = useState<string | null>(null);
  const tech = [...new Set(P.flatMap((p) => p.stack))].slice(0, 12).map((t) => ({ t, in: P.map((p) => p.stack.includes(t) || p.analysis.tech.some((x) => x.name === t)) }));
  const gaps = P.flatMap((p) => [...p.analysis.quality.filter((q) => q.kind === "risk"), ...p.analysis.insights.filter((q) => q.kind === "warn"), ...p.analysis.quality.filter((q) => q.kind === "warn")].map((c) => ({ p, c })));
  const tot = P.map((p) => ({ p, n: p.analysis.exhibits.length })); const max = Math.max(...tot.map((t) => t.n), 1);
  if (!P.length) return <><PageHead title="Insights" /><p className="text-graphite max-w-[46ch]">Insights compare your projects. Add one to start.</p><Btn className="mt-7" kind="primary" href="/app/analyze">Add a project</Btn></>;
  return <><PageHead title="Insights" sub="What your projects say together, and what would make them more convincing." />
    <section><h2 className="head text-[22px] border-b border-ink pb-2">Evidence found</h2><div className="mt-5 space-y-4">{tot.map(({ p, n }) => <Link key={p.id} href={`/app/analyze/${p.id}`} className="grid sm:grid-cols-[150px_1fr] gap-x-4 gap-y-1 items-center group"><span className="font-medium group-hover:underline truncate">{p.short}</span><span className="flex items-center gap-3"><motion.span className="h-8 bg-mark border border-ink" initial={{ width: 0 }} animate={{ width: `${(n / max) * 80}%` }} transition={{ duration: 0.7, ease: EASE }} /><span className="text-[13px] text-mute whitespace-nowrap">{n} {n === 1 ? "exhibit" : "exhibits"}</span></span></Link>)}</div></section>
    <div className="grid xl:grid-cols-2 gap-x-14 gap-y-12 mt-14"><section><h2 className="head text-[22px] border-b border-ink pb-2">Technology you can show</h2><table className="w-full mt-2 text-[14px]"><thead><tr><th className="sr-only">Technology</th>{P.map((p) => <th key={p.id} className="text-left font-normal text-[13px] text-mute py-2">{p.short}</th>)}</tr></thead><tbody>{tech.map((x) => <tr key={x.t} onMouseEnter={() => setPick(x.t)} onMouseLeave={() => setPick(null)} className={clsx("border-t border-rule transition-colors", pick === x.t && "bg-sheet")}><th scope="row" className="text-left font-medium py-2.5">{x.t}</th>{x.in.map((y, i) => <td key={i} className="w-[26%]">{y ? <Link href={`/app/analyze/${P[i].id}`} aria-label={`${x.t} in ${P[i].short}`} className="inline-block h-4 w-12 bg-mark border border-ink hover:bg-ink" /> : <span className="text-mute" aria-label="Not used">–</span>}</td>)}</tr>)}</tbody></table></section>
      <section><h2 className="head text-[22px] border-b border-ink pb-2">Worth doing next</h2>{gaps.map(({ p, c }) => { const k = p.id + c.title; return <label key={k} htmlFor={k} className="flex gap-4 border-b border-rule py-3.5"><input id={k} type="checkbox" checked={!!plan[k]} onChange={(e) => set({ plan: { ...plan, [k]: e.target.checked } })} className="mt-1 h-4 w-4 accent-[#16191B]" /><span className={clsx(plan[k] && "opacity-50")}><span className={clsx("font-medium", plan[k] && "line-through")}>{p.short}: {c.title}</span><span className="block text-[14px] text-graphite mt-0.5">{c.body}</span></span></label>; })}</section></div></>;
}
export function Settings() {
  const { folio, set, reduce, tone, toast, handle } = useStore();
  const sec = "grid lg:grid-cols-[240px_minmax(0,560px)] gap-x-10 gap-y-4 border-t border-ink pt-5 pb-10";
  return <><PageHead title="Settings" />
    <section className={sec}><h2 className="head text-[22px]">Account</h2><Account /></section>
    <section className={sec}><h2 className="head text-[22px]">Profile</h2><label className="block"><span className="block text-[14px] mb-1.5">Display name</span><input id="name" className="field" value={folio.name} onChange={(e) => set((s) => ({ folio: { ...s.folio, name: e.target.value } }))} /><span className="text-[13px] text-mute">Used on reports and published pages. Your public address is /folio/{handle}. <Link className="lnk" href="/app/profile?tab=details">Edit all your details</Link></span></label></section>
    <section className={sec}><h2 className="head text-[22px]">Writing</h2><div role="radiogroup" aria-label="Default tone" className="grid sm:grid-cols-3 gap-2">{(["plain", "confident", "technical"] as Tone[]).map((t) => <button key={t} type="button" role="radio" aria-checked={tone === t} onClick={() => { set({ tone: t }); toast(`New reports will start in a ${t} tone`); }} className={clsx("border border-ink p-3 capitalize head text-[18px] text-left", tone === t ? "bg-mark" : "bg-sheet hover:bg-white")}>{t}</button>)}</div></section>
    <section className={sec}><h2 className="head text-[22px]">Motion</h2><Switch label="Reduce motion" hint="Your system setting is always respected." on={reduce} onChange={(v) => set({ reduce: v })} /></section></>;
}
