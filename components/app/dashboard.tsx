"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import clsx from "clsx";
import { Plus } from "lucide-react";
import { CRITERIA, FORMATS, type Project } from "@/lib/data";
import { draftKey, newDraft, useStore } from "@/lib/store";
import { Btn, EASE, LevelCell } from "@/components/ui";
import { Shot } from "@/components/shots";
import { Doc, Fit } from "@/components/doc";

export const score = (p: Project) => CRITERIA.reduce((n, c) => n + p.readiness[c], 0);
const fixHref = (p: Project, c: string) => c === "Story" ? `/app/write/${p.id}` : c === "Screens" ? `/app/studio?project=${p.id}&format=case` : c === "Page" ? "/app/portfolio" : c === "Evidence" ? `/app/studio?project=${p.id}&format=case&verify=1` : `/app/analyze/${p.id}`;

export function ProjectRow({ p }: { p: Project }) {
  const { reports } = useStore(); const n = reports.filter((r) => r.projectId === p.id).length;
  return <Link href={`/app/analyze/${p.id}`} className="group grid grid-cols-[84px_1fr] md:grid-cols-[132px_minmax(0,1fr)_170px] gap-x-5 gap-y-3 py-5 border-b border-rule items-start">
    <div className="overflow-hidden border border-ink"><motion.div whileHover={{ scale: 1.06 }} transition={{ duration: 0.5, ease: EASE }}>{p.shots[0] ? <Shot id={p.shots[0]} className="block w-full aspect-[3/2]" /> : <div className="aspect-[3/2] grid place-items-center text-white" style={{ background: p.tint }}><span className="head text-[30px]">{p.title[0]}</span></div>}</motion.div></div>
    <div className="min-w-0"><div className="flex flex-wrap items-baseline gap-x-3"><h3 className="head text-[24px] group-hover:bg-mark transition-colors">{p.title}</h3><span className="text-[13px] text-mute">{p.category}</span></div><p className="mt-1.5 text-[14px] text-graphite max-w-[58ch]">{p.blurb}</p><p className="mono text-mute mt-2">{p.stack.join(" / ")}</p></div>
    <div className="col-start-2 md:col-start-3 flex md:flex-col gap-x-5 gap-y-1.5 flex-wrap md:items-start"><span className="inline-flex items-center gap-2 text-[13px]"><span className="block h-2.5 w-2.5 bg-mark border border-ink" />Analysed</span><span className="text-[13px]">{n} {n === 1 ? "report" : "reports"}</span><span className="text-[13px] text-mute">{p.updated}</span></div>
  </Link>;
}
export function Dashboard() {
  const { projects, reports, folio, drafts, toast } = useStore(); const r = useRouter(); const [over, setOver] = useState(false);
  if (!projects.length) return <Welcome name={folio.name} />;
  const ready = projects.filter((p) => score(p) >= 10).length, rest = projects.length - ready;
  const words = ["No", "One", "Two", "Three", "Four", "Five"];
  return <>
    <div className="grid xl:grid-cols-[1fr_320px] gap-x-12 gap-y-8 items-end">
      <div><p className="text-mute mb-3">Welcome back{folio.name && `, ${folio.name}`}</p><h1 className="display text-[clamp(40px,4.8vw,68px)]">{words[ready] ?? ready} {ready === 1 ? "project is" : "projects are"} ready to show. {rest > 0 && `${words[rest] ?? rest} ${rest === 1 ? "needs" : "need"} work.`}</h1></div>
      <button type="button" onClick={() => r.push("/app/analyze")} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); r.push("/app/analyze?source=zip"); toast("Add the ZIP here to start"); }} className={clsx("group flex items-center gap-4 p-5 text-left border border-mark bg-mark hover:bg-ink hover:text-mark hover:border-ink transition-colors", over && "outline-2 outline-offset-4 outline-dashed outline-ink")}><Plus size={26} strokeWidth={1.6} /><span><span className="block head text-[20px]">Add a project</span><span className="block text-[13px]">GitHub, ZIP, website, files or text</span></span></button>
    </div>
    <section className="mt-12"><div className="flex items-baseline justify-between border-b border-ink pb-2"><h2 className="head text-[22px]">Recent projects</h2><Link href="/app/projects" className="lnk text-[14px]">All projects</Link></div>{projects.slice(0, 4).map((p) => <ProjectRow key={p.id} p={p} />)}</section>
    <div className="mt-14 grid grid-cols-[minmax(0,1fr)] xl:grid-cols-[1.15fr_1fr] gap-x-14 gap-y-12">
      <section><div className="flex items-baseline justify-between border-b border-ink pb-2"><h2 className="head text-[22px]">Showcase readiness</h2><span className="text-[13px] text-mute">Choose a cell to fix it</span></div>
        <div className="overflow-x-auto thin"><table className="w-full min-w-[480px] mt-4 border-separate border-spacing-y-2"><thead><tr><th className="sr-only">Project</th>{CRITERIA.map((c) => <th key={c} scope="col" className="text-left text-[12px] font-normal text-mute px-0.5">{c}</th>)}</tr></thead><tbody>{projects.slice(0, 5).map((p) => <tr key={p.id}><th scope="row" className="text-left font-medium text-[14px] pr-4 max-w-[130px] truncate">{p.short}</th>{CRITERIA.map((c) => <td key={c} className="px-0.5 w-[13%]"><Link href={fixHref(p, c)} className="block hover:outline-2 hover:outline-blueprint hover:outline-offset-1"><LevelCell v={p.readiness[c]} label={`${p.short}, ${c}`} /></Link></td>)}</tr>)}</tbody></table></div>
        <div className="flex gap-6 text-[13px] text-mute mt-2">{["Missing", "Partial", "Ready"].map((l, i) => <span key={l} className="flex items-center gap-2"><span className="w-6"><LevelCell v={i as 0 | 1 | 2} label={l} /></span>{l}</span>)}</div></section>
      <section><div className="flex items-baseline justify-between border-b border-ink pb-2"><h2 className="head text-[22px]">Recent reports</h2><Link href="/app/studio" className="lnk text-[14px]">Report Studio</Link></div>
        {!reports.length && <p className="mt-4 text-mute text-[14px]">Reports you edit or export appear here.</p>}<div className="grid grid-cols-3 gap-4 mt-4">{reports.slice(0, 3).map((x) => { const p = projects.find((q) => q.id === x.projectId); if (!p) return null; return <Link key={x.id} href={`/app/studio?project=${p.id}&format=${x.format}`} className="group"><motion.div whileHover={{ y: -5 }} transition={{ duration: 0.35, ease: EASE }} className="border border-ink bg-white"><Fit crop className="aspect-[3/4]"><div aria-hidden inert><Doc p={p} format={x.format} draft={drafts[draftKey(p.id, x.format)] ?? newDraft(p, x.format, "plain")} /></div></Fit></motion.div><p className="mt-2 text-[14px] leading-tight group-hover:underline">{FORMATS.find((f) => f.id === x.format)!.name}</p><p className="text-[12px] text-mute">{p.short}, {x.when}</p></Link>; })}</div></section>
    </div></>;
}
function Welcome({ name }: { name?: string }) {
  return <div><h1 className="display text-[clamp(44px,6vw,88px)] max-w-[10em]">{name ? `${name}, ` : ""}{name ? "add" : "Add"} your first project.</h1><p className="mt-5 text-graphite text-[17px] max-w-[46ch]">Point Exhibit at something you built. It reads the files, shows what it found, and drafts pages you can edit and publish.</p><div className="mt-8 flex flex-wrap gap-3"><Btn kind="primary" href="/app/analyze?source=github">Use a GitHub repository</Btn><Btn href="/app/analyze?source=zip">Upload a ZIP</Btn><Btn href="/app/analyze">Other ways</Btn></div>
    <ol className="mt-16 grid md:grid-cols-3 border-t border-ink">{[["Understand", "Your files are read where possible in your browser."], ["Analyse", "Each finding points to the file it came from."], ["Showcase", "Edit the draft, then publish a page anyone can open."]].map(([t, b], i) => <li key={t} className="pt-4 pr-8 pb-6"><h2 className="head text-[24px]"><span className="mk mr-2">{i + 1}</span>{t}</h2><p className="mt-2 text-[14px] text-graphite">{b}</p></li>)}</ol></div>;
}
export function ProjectsPage() {
  const { projects } = useStore(); const [q, setQ] = useState(""); const [cat, setCat] = useState("All"); const [sort, setSort] = useState("Recent");
  const cats = ["All", ...new Set(projects.map((p) => p.category))];
  let L = projects.filter((p) => (cat === "All" || p.category === cat) && (p.title + p.stack.join(" ") + p.blurb).toLowerCase().includes(q.toLowerCase()));
  if (sort === "Readiness") L = [...L].sort((a, b) => score(b) - score(a)); if (sort === "Name") L = [...L].sort((a, b) => a.title.localeCompare(b.title));
  return <><div className="flex flex-wrap items-end justify-between gap-5 mb-8"><h1 className="display text-[clamp(40px,4.6vw,64px)]">My Projects</h1><Btn kind="primary" href="/app/analyze">Add a project</Btn></div>
    <div className="grid sm:grid-cols-[1fr_auto_auto] gap-3 mb-2" hidden={!projects.length}><input id="q" className="field" placeholder="Search by name or technology" aria-label="Search projects" value={q} onChange={(e) => setQ(e.target.value)} /><select id="cat" aria-label="Category" className="field" value={cat} onChange={(e) => setCat(e.target.value)}>{cats.map((c) => <option key={c}>{c}</option>)}</select><select id="sort" aria-label="Sort" className="field" value={sort} onChange={(e) => setSort(e.target.value)}>{["Recent", "Readiness", "Name"].map((c) => <option key={c}>{c}</option>)}</select></div>
    <div>{L.map((p) => <motion.div layout key={p.id} transition={{ duration: 0.4, ease: EASE }}><ProjectRow p={p} /></motion.div>)}</div>
    {!projects.length ? <Welcome /> : !L.length && <div className="py-14"><p className="head text-[24px]">Nothing matches that search.</p><button type="button" className="lnk mt-2" onClick={() => { setQ(""); setCat("All"); }}>Clear filters</button></div>}</>;
}
