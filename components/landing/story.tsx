"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";
import clsx from "clsx";
import { ArrowRight } from "lucide-react";
import { Btn, EASE, ExTag, Logo, Mark } from "@/components/ui";
import { Doc, Fit } from "@/components/doc";
import { EXAMPLE } from "@/lib/example";
import { FORMATS, type FormatId } from "@/lib/data";
import { ExampleProvider, newDraft } from "@/lib/store";
import { parseRepo } from "@/lib/intake";
import { Dashboard } from "@/components/app/dashboard";
import { Workspace as Analysis } from "@/components/app/analysis";
import { FolioPage } from "@/components/published";
import { Rail } from "@/components/app/shell";

const bk = EXAMPLE;
const pad = "px-5 md:px-10 xl:px-14";
const blank = { template: "monograph" as const, style: "essay" as const, shots: true, tech: true, order: ["example"], hidden: [], published: ["example"], site: true, name: "Asha", line: "I build small tools for public places.", about: "Developer and designer.", cover: {} };

export function RepoInput({ id, dark }: { id: string; dark?: boolean }) {
  const r = useRouter(); const [v, setV] = useState(""); const [err, setErr] = useState("");
  const go = (e: React.FormEvent) => { e.preventDefault(); if (v.trim() && !parseRepo(v)) return setErr("Enter a link such as github.com/owner/name."); const t = `/app/analyze${v.trim() ? `?source=github&ref=${encodeURIComponent(v.trim())}` : ""}`; r.push(`/signup?callbackUrl=${encodeURIComponent(t)}`); };
  return <form onSubmit={go} noValidate><label htmlFor={id} className="block text-[14px] mb-2">Paste a GitHub repository</label><div className="flex flex-col sm:flex-row border border-ink bg-sheet focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-blueprint"><input id={id} value={v} onChange={(e) => { setV(e.target.value); setErr(""); }} placeholder="github.com/you/project" spellCheck={false} autoComplete="off" className="mono text-[16px]! w-full sm:w-auto sm:flex-1 min-w-0 h-14 shrink-0 sm:shrink px-4 bg-transparent outline-none placeholder:text-mute" /><Btn type="submit" kind={dark ? "dark" : "primary"} className="h-14!">Analyse Your Project<ArrowRight size={17} /></Btn></div>{err && <p role="alert" className="mt-2 text-alert text-[14px] font-medium">{err}</p>}</form>;
}

/* 42 files fold into one weak sentence, then open into a strong one. */
const NAMES = ["reserve/route.ts", "returns.ts", "loans.test.ts", "desk/page.tsx", "schema.sql", "queue.ts", "books/page.tsx", "limits.ts", "auth.ts", "copies.ts", "readers.ts", "search.ts", "events.ts", "README.md"];
function Chip({ i, p }: { i: number; p: MotionValue<number> }) {
  const a = 0.04 + (i % 7) * 0.018 + Math.floor(i / 7) * 0.012;
  const y = useTransform(p, [a, a + 0.3], [0, (2.5 - Math.floor(i / 7)) * 44]); const x = useTransform(p, [a + 0.06, a + 0.34], [0, (3 - (i % 7)) * 70]); const o = useTransform(p, [a + 0.1, a + 0.27], [1, 0]); const s = useTransform(p, [a, a + 0.34], [1, 0.5]);
  return <motion.span style={{ x, y, opacity: o, scale: s }} className="mono text-[10.5px]! border border-ink bg-sheet px-2 h-9 flex items-center truncate">{NAMES[i % NAMES.length]}</motion.span>;
}
function Strong() {
  return <div><p className="text-[14px] text-mute mb-3">What the same project can prove</p><p className="head text-[clamp(25px,3vw,42px)] leading-[1.22]!">Built a library lending system where <Mark delay={0.2}>returns run in one transaction</Mark>, staff see requests <Mark delay={0.55}>as they arrive</Mark>, and the loan rules are <Mark delay={0.9}>covered by tests</Mark>.</p><ul className="mt-7 space-y-3">{[["02", "lib/returns.ts"], ["04", "app/desk/page.tsx"], ["03", "tests/loans.test.ts"]].map(([id, f], i) => <motion.li key={id} className="flex items-center gap-3" initial={{ opacity: 0, x: -14 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: 0.5 + i * 0.35, duration: 0.5, ease: EASE }}><svg width="48" height="2" aria-hidden><motion.path d="M0 1H48" stroke="#2B4E86" strokeWidth="2" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }} transition={{ delay: 0.5 + i * 0.35, duration: 0.6 }} /></svg><ExTag id={id} on /><span className="mono">{f}</span></motion.li>)}</ul></div>;
}
export function Problem() {
  const ref = useRef<HTMLElement>(null); const os = useReducedMotion(); const [rm, setRm] = useState(false); useEffect(() => setRm(!!os), [os]); const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const weak = useTransform(p, [0.44, 0.52, 0.7, 0.74], [0, 1, 1, 0]); const strike = useTransform(p, [0.56, 0.66], ["0% 2px", "100% 2px"]); const [late, setLate] = useState(false); const [n, setN] = useState(42);
  useEffect(() => p.on("change", (v) => { setLate(v > 0.74); setN(Math.max(1, Math.round(42 - Math.min(1, Math.max(0, (v - 0.05) / 0.42)) * 41))); }), [p]);
  const H = <><h2 className="display text-[clamp(42px,4.3vw,66px)]">Months of work.<br />One flat sentence.</h2><p className="mt-5 text-[17px] text-graphite max-w-[32em]">You built something real. Then a recruiter, client or examiner asks about it, and all of it shrinks to a line that could describe anybody&apos;s project.</p></>;
  if (rm) return <section id="problem" className={clsx(pad, "border-t border-ink py-20 grid lg:grid-cols-12 gap-6 scroll-mt-16")}><div className="lg:col-span-4">{H}</div><div className="lg:col-span-7 lg:col-start-6"><p className="text-[26px] text-mute line-through mb-10">Made a library website using React and a database.</p><Strong /></div></section>;
  return <section id="problem" ref={ref} className="border-t border-ink h-[280vh] relative"><div className={clsx(pad, "sticky top-16 h-[calc(100svh-4rem)] overflow-hidden grid grid-cols-[minmax(0,1fr)] lg:grid-cols-12 gap-x-6 gap-y-6 content-center items-center")}>
    <div className="lg:col-span-4">{H}<p className="mt-8 hidden lg:flex items-baseline gap-3" aria-hidden><span className="display text-[92px] tnum">{late ? 3 : n}</span><span className="text-mute">{late ? "claims, each with proof" : n === 1 ? "sentence" : "files in the project"}</span></p></div>
    <div className="lg:col-span-7 lg:col-start-6 relative h-[400px] sm:h-[430px]">
      <div aria-hidden className="absolute inset-0 grid grid-cols-3 sm:grid-cols-7 gap-2 content-center max-sm:[&>*:nth-child(n+22)]:hidden">{Array.from({ length: 42 }, (_, i) => <Chip key={i} i={i} p={p} />)}</div>
      <motion.div style={{ opacity: weak }} className="absolute inset-0 flex flex-col justify-center pointer-events-none"><p className="text-[14px] text-mute mb-3">On the resume today</p><p className="text-[clamp(24px,2.9vw,40px)] leading-[1.35] text-graphite"><motion.span className="[box-decoration-break:clone]" style={{ backgroundImage: "linear-gradient(#A8321A,#A8321A)", backgroundRepeat: "no-repeat", backgroundPosition: "0 55%", backgroundSize: strike }}>Made a library website using React and a database.</motion.span></p></motion.div>
      <AnimatePresence>{late && <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }} transition={{ duration: 0.5, ease: EASE }} className="absolute inset-0 flex flex-col justify-center"><Strong /></motion.div>}</AnimatePresence>
    </div></div></section>;
}

const MAKE: [FormatId, string, string][] = [["case", "Portfolio case study", "The full story, with screens and a diagram. Publish it as a page."], ["resume", "Resume section", "Two lines and a few bullets you can defend in an interview."], ["technical", "Technical report", "Architecture, decisions and limits for a reviewer or examiner."], ["deck", "Presentation", "Five slides, ready to talk through."], ["readme", "README", "The front page your repository is missing."]];
export function Create() {
  const [f, setF] = useState<FormatId>("case"); const ref = useRef<HTMLElement>(null); const m = MAKE.find((x) => x[0] === f)!;
  const draft = { ...newDraft(bk, f, "plain"), shots: f === "readme" || f === "resume" ? [] : bk.shots };
  return <section id="create" ref={ref} className="border-t border-ink scroll-mt-16"><div className={clsx(pad, "pt-20 lg:pt-28")}><h2 className="display text-[clamp(44px,6vw,92px)] max-w-[12em]">One set of facts. Every format you need.</h2><p className="mt-5 text-[17px] text-graphite max-w-[40em]">The yellow phrase comes from one piece of code. Watch it travel through each document.</p></div>
    <div className={clsx(pad, "grid grid-cols-[minmax(0,1fr)] lg:grid-cols-12 gap-x-6 pb-16")}>
      <div className="lg:col-span-4 hidden lg:block">{MAKE.map(([id, t, b]) => <motion.div key={id} onViewportEnter={() => setF(id)} viewport={{ margin: "-49% 0px -49% 0px" }} className="min-h-[62vh] flex flex-col justify-center"><button type="button" onClick={() => setF(id)} aria-pressed={f === id} className="text-left"><span className={clsx("display text-[clamp(34px,3.6vw,54px)] transition-colors duration-300", f === id ? "text-ink" : "text-mute/50 hover:text-mute")}><span className={clsx(f === id && "mk")}>{t}</span></span><span className={clsx("block mt-3 text-[16px] max-w-[26em] transition-opacity duration-300", f === id ? "opacity-100" : "opacity-60")}>{b}</span></button></motion.div>)}</div>
      <div className="lg:hidden mt-8"><div className="flex gap-2 overflow-x-auto noscroll pb-3">{MAKE.map(([id, t]) => <button key={id} type="button" aria-pressed={f === id} onClick={() => setF(id)} className={clsx("border border-ink px-3 h-11 whitespace-nowrap", f === id ? "bg-mark" : "bg-sheet")}>{t}</button>)}</div><p className="text-[15px] text-graphite mb-4">{m[2]}</p></div>
      <div className="lg:col-span-7 lg:col-start-6"><div className="lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] flex items-center"><div className="relative w-full border border-ink bg-[#CFD3CD] p-[4%] h-[440px] sm:h-[600px] lg:h-[78vh] overflow-hidden"><AnimatePresence mode="popLayout" initial={false}><motion.div key={f} initial={{ y: "104%", rotate: 2.5 }} animate={{ y: 0, rotate: 0 }} exit={{ y: "-8%", rotate: -1, opacity: 0, scale: 0.96 }} transition={{ duration: 0.75, ease: EASE }}><div aria-hidden inert className="border border-ink"><ExampleProvider><Fit><Doc p={bk} format={f} draft={draft} verify /></Fit></ExampleProvider></div></motion.div></AnimatePresence><span className="absolute left-0 bottom-0 bg-ink text-sheet mono px-3 py-1.5">Example: {m[1]}</span></div></div></div>
    </div></section>;
}

type V = "overview" | "analysis" | "studio" | "portfolio";
const VIEWS: [V, string, string, string][] = [["overview", "Overview", "/app", "See what is ready to show and what still needs proof."], ["analysis", "Analysis", "/app/analyze", "Every finding opens the source it came from."], ["studio", "Report Studio", "/app/studio", "Edit on the left, see the finished page on the right."], ["portfolio", "Portfolio", "/app/portfolio", "Publish a page that looks nothing like a dashboard."]];
export function Workspace() {
  const [v, setV] = useState<V>("overview"); const box = useRef<HTMLDivElement>(null); const seen = useInView(box, { amount: 0.5, once: true }); const [auto, setAuto] = useState(true); const rm = useReducedMotion(); const cur = VIEWS.find((x) => x[0] === v)!;
  /* One guided pass, then it stays where it ends. Any click takes over. */
  useEffect(() => { if (!seen || !auto || rm) return; const i = VIEWS.findIndex((x) => x[0] === v); if (i === VIEWS.length - 1) { setAuto(false); return; } const t = setTimeout(() => setV(VIEWS[i + 1][0]), 3400); return () => clearTimeout(t); }, [seen, auto, v, rm]);
  const d = newDraft(bk, "case", "plain"); const secs = FORMATS.find((x) => x.id === "case")!.sections;
  return <section id="workspace" className="border-t border-ink scroll-mt-16 overflow-hidden"><div className={clsx(pad, "pt-20 lg:pt-28")}><h2 className="display text-[clamp(44px,6vw,92px)]">A workspace for finished work.</h2>
    <div role="tablist" aria-label="Workspace views" className="mt-9 grid grid-cols-2 lg:grid-cols-4 border border-ink">{VIEWS.map(([id, t, , b]) => <button key={id} role="tab" aria-selected={v === id} type="button" onClick={() => { setAuto(false); setV(id); }} className="relative text-left p-4 border-ink lg:border-r last:border-r-0 max-lg:odd:border-r max-lg:[&:nth-child(-n+2)]:border-b overflow-hidden">{v === id && <motion.span layoutId="wsv" className="absolute inset-0 bg-mark" transition={{ duration: 0.45, ease: EASE }} />}<span className="relative head text-[21px] block">{t}</span><span className="relative text-[13px] hidden sm:block mt-1">{b}</span></button>)}</div>
    <div ref={box} className="border border-t-0 border-b-0 border-ink bg-paper"><Fit base={1240} crop className="aspect-[1240/760]"><ExampleProvider><div aria-hidden inert className="flex h-[760px] overflow-hidden bg-paper [&_aside:first-child]:flex"><Rail path={cur[2]} /><AnimatePresence mode="wait" initial={false}><motion.div key={v} className="flex-1 min-w-0 overflow-hidden" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.4, ease: EASE }}>
      {v === "overview" && <div className="p-10"><Dashboard /></div>}{v === "analysis" && <div className="p-10"><Analysis id="example" /></div>}
      {v === "studio" && <div className="grid grid-cols-[400px_1fr] h-full"><div className="p-8 border-r border-ink">{secs.map((s, i) => <div key={s.key} className="border-t border-ink pt-3 pb-5"><p className="head text-[19px]">{i === 1 ? <span className="mk">{s.label}</span> : s.label}</p><p className="field mt-2">{d.text[s.key]}</p></div>)}</div><div className="bg-[#CFD3CD] p-8"><Fit><Doc p={bk} format="case" draft={d} verify /></Fit></div></div>}
      {v === "portfolio" && <FolioPage f={blank} projects={[bk]} preview />}
    </motion.div></AnimatePresence></div></ExampleProvider></Fit></div></div></section>;
}

export function Final() {
  const words = "Every project has a story. Make yours count.".split(" ");
  return <><section className={clsx(pad, "bg-mark py-24 lg:py-36 border-t border-ink")}><h2 aria-label={words.join(" ")} className="display text-[clamp(56px,10vw,168px)] max-w-[9em]">{words.map((w, i) => <span key={i} aria-hidden className="inline-block overflow-hidden align-bottom pb-[.16em] -mb-[.16em] mr-[.2em]"><motion.span className="inline-block" initial={{ y: "70%", rotate: 4 }} whileInView={{ y: 0, rotate: 0 }} viewport={{ once: true, margin: "0px 0px -10% 0px" }} transition={{ duration: 0.8, delay: i * 0.06, ease: EASE }}>{w}</motion.span></span>)}</h2><div className="mt-12 max-w-[620px]"><RepoInput id="repo-end" dark /><p className="mt-4 text-[14px]">No repository? <Link className="lnk" href="/signup?callbackUrl=%2Fapp%2Fanalyze">Start with a ZIP, website, images or notes</Link></p></div></section>
    <footer className={clsx(pad, "bg-ink text-sheet py-12 dark-room")}><div className="flex flex-wrap justify-between gap-8"><div><Logo /><p className="mt-3 text-[14px] text-roommute max-w-[34em]">Build something. Let it be understood. Show the world what you created.</p></div><nav aria-label="Footer" className="flex flex-wrap gap-x-8 gap-y-2 text-[14px]"><Link href="/mentors" className="lnk">Mentors</Link><Link href="/signup" className="lnk">Create account</Link><Link href="/signin" className="lnk">Sign in</Link></nav></div><p className="mt-10 text-[13px] text-roommute">Projects shown on this page are examples.</p></footer></>;
}
