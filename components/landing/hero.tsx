"use client";
import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import clsx from "clsx";
import { RotateCcw } from "lucide-react";
import { Shot } from "@/components/shots";
import Link from "next/link";
import { EASE } from "@/components/ui";
import { RepoInput } from "./story";

const W = 860, H = 680, CX = 430, CY = 340;
type P = [cx: number, cy: number, rot: number, scale: number, op?: number];
interface F { id: string; ex: string; w: number; h: number; p: [P, P, P]; node: React.ReactNode }
const code = "whitespace-pre font-mono text-[10.5px] leading-[1.55]";

const FR: F[] = [
  { id: "code", ex: "01", w: 260, h: 140, p: [[140, 130, -9, 0.95], [240, 100, 0, 1], [312, 528, 0, 1.06]], node: <div className={clsx("h-full bg-room text-[#D9DEDD] p-3", code)}><span className="text-roommute">lib/returns.ts</span>{"\n"}await db.transaction({"\n"}{"  async (tx) => {"}{"\n"}{"    "}await tx.<span className="text-mark">loans</span>.close(id);{"\n"}{"    "}await tx.<span className="text-mark">copies</span>.release(c);{"\n"}{"  }"})</div> },
  { id: "menu", ex: "02", w: 270, h: 180, p: [[640, 170, 6, 0.9], [235, 290, 0, 1], [336, 322, 0, 1.2]], node: <Shot id="ex-shelf" className="block h-full w-full" /> },
  { id: "schema", ex: "03", w: 176, h: 116, p: [[412, 92, -4, 0.95], [282, 470, 0, 1], [575, 528, 0, 1.26]], node: <div className={clsx("h-full bg-sheet p-3 text-[10px]!", code)}><b className="border-b border-ink block pb-1 mb-1">loans</b>id            uuid{"\n"}copy_id       uuid{"\n"}reader_id     uuid{"\n"}due_on        date</div> },
  { id: "deps", ex: "04", w: 180, h: 90, p: [[190, 606, 7, 1], [280, 600, 0, 1], [785, 200, 0, 0.3, 0]], node: <div className={clsx("h-full bg-sheet p-3", code)}>{"next        ^15.1.0\nreact       ^19.0.0\npg          ^8.13.0\ntypescript  ^5"}</div> },
  { id: "kitchen", ex: "05", w: 240, h: 160, p: [[262, 372, 5, 0.85], [610, 110, 0, 1], [604, 268, 0, 0.683]], node: <Shot id="ex-desk" className="block h-full w-full" /> },
  { id: "arch", ex: "06", w: 220, h: 130, p: [[700, 430, -7, 1], [600, 285, 0, 1], [604, 382, 0, 0.745]], node: <svg viewBox="0 0 220 130" className="block h-full w-full bg-sheet"><g fill="none" stroke="#2B4E86" strokeWidth="1.4"><path d="M70 32h76M180 48v34M146 98H70" /></g>{[[10, 16, "Reader"], [148, 16, "Loans"], [148, 82, "Events"], [10, 82, "Desk"]].map(([x, y, t]) => <g key={t}><rect x={x} y={y} width="62" height="32" fill="#E7E9E4" stroke="#16191B" /><text x={+x + 31} y={+y + 20} fontSize="11.5" fontWeight="600" textAnchor="middle" fontFamily="var(--f-code)">{t}</text></g>)}</svg> },
  { id: "k6", ex: "07", w: 200, h: 100, p: [[486, 606, 4, 1], [590, 430, 0, 1], [785, 330, 0, 0.3, 0]], node: <div className={clsx("h-full bg-room text-[#D9DEDD] p-3", code)}><span className="text-roommute">tests/loans.test.ts</span>{"\nit('stops at five', () => {\n  expect(canBorrow(r))\n    .toBe(false)"}</div> },
  { id: "readme", ex: "08", w: 150, h: 180, p: [[76, 380, -12, 0.85], [565, 585, 0, 0.95], [785, 460, 0, 0.3, 0]], node: <div className="h-full bg-sheet p-3"><div className="font-mono text-[10px] text-mute mb-2">docs/ROADMAP.md</div>{[90, 100, 70, 95, 100, 40, 85, 100, 60].map((w, i) => <div key={i} className={clsx("mb-[7px] h-[5px]", i % 5 === 0 ? "bg-ink" : "bg-rule")} style={{ width: `${w}%` }} />)}</div> },
  { id: "ticket", ex: "09", w: 110, h: 130, p: [[772, 276, 11, 0.95], [712, 580, 0, 1], [785, 575, 0, 0.3, 0]], node: <div className="h-full bg-white p-3 text-[11px] leading-[1.5]"><b className="text-[19px] block head">Hold 118</b>Maps<div className="border-t border-dashed border-ink my-1.5" />Copy 2<br />Due 14 days</div> },
];
const PHASES = ["Your files", "Evidence", "Structure", "Finished page"];
const SAY = ["You add a repository, ZIP, website or screens.", "Exhibit reads the files and numbers what it finds.", "Findings are sorted into features, design and proof.", "You get a page you can edit, export and publish."];
const at = (f: F, ph: number): P => ph === 0 ? f.p[0] : ph === 1 ? [f.p[0][0] + (CX - f.p[0][0]) * 0.06, f.p[0][1] + (CY - f.p[0][1]) * 0.06, f.p[0][2] * 0.35, f.p[0][3]] : f.p[ph - 1];
const path = (f: F, ph: number) => { const [x, y] = at(f, ph); if (ph >= 2) { const s = x < CX; const ex = s ? x + f.w / 2 : x - f.w / 2; return `M ${ex} ${y} C ${(ex + CX) / 2} ${y} ${(ex + CX) / 2} ${y} ${CX} ${y}`; } return `M ${x} ${y} C ${(x + CX) / 2} ${y} ${CX} ${(y + CY) / 2} ${CX} ${CY}`; };

export function HeroStage() {
  const os = useReducedMotion(); const box = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(0); const [ph, setPh] = useState(0); const [run, setRun] = useState(0); const [msg, setMsg] = useState(false); const [live, setLive] = useState(false);
  useEffect(() => { const el = box.current!; const ro = new ResizeObserver(() => setK(el.clientWidth / (el.clientWidth < 600 ? 620 : W))); ro.observe(el); return () => ro.disconnect(); }, []);
  useEffect(() => {
    if (os) { setPh(3); setMsg(true); setLive(true); return; }
    setPh(0); setMsg(false); setLive(false);
    const t = [setTimeout(() => setLive(true), 80), setTimeout(() => setPh(1), 2000), setTimeout(() => setPh(2), 3900), setTimeout(() => setPh(3), 6000), setTimeout(() => setMsg(true), 7300)];
    timers.current = t; return () => t.forEach(clearTimeout);
  }, [run, os]);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const go = (i: number) => { timers.current.forEach(clearTimeout); setLive(true); setPh(i); setMsg(i === 3); };
  return <div>
    <div ref={box} className="relative overflow-hidden lg:overflow-visible" style={{ height: H * k || undefined, aspectRatio: k ? undefined : "860/680" }} role="img" aria-label="Scattered code, screens and notes from a project connect, line up and become a finished case study page.">
      <div aria-hidden className="absolute top-0 left-1/2 origin-top" style={{ width: W, height: H, marginLeft: -W / 2, transform: `scale(${k})`, opacity: k ? 1 : 0 }}>
        {/* the page the pieces become */}
        <motion.div className="absolute plate ticks" style={{ left: 150, top: 20, width: 560, height: 620 }} initial={false} animate={{ opacity: ph === 3 ? 1 : 0, scale: ph === 3 ? 1 : 0.97 }} transition={{ duration: 0.7, delay: ph === 3 ? 0.35 : 0, ease: EASE }}>
          <div className="px-6 pt-5">
            <div className="flex justify-between font-mono text-[11px] text-mute"><span>Example case study</span><span>9 exhibits</span></div>
            <div className="font-serif text-[54px] leading-none tracking-[-.03em] mt-2">Shelfmark</div>
            <p className="font-serif text-[16px] leading-[1.35] mt-3 max-w-[480px]">A lending desk for small libraries. Every return runs in <motion.span className="mk" initial={false} animate={{ backgroundSize: ph === 3 ? "100% 86%" : "0% 86%" }} transition={{ duration: 0.5, delay: ph === 3 ? 1.3 : 0 }}>one transaction</motion.span>, so stock never drifts.</p>
          </div>
          <div className="absolute left-6 bottom-3 font-mono text-[10px] text-mute">Fig. 1 From reservation to desk</div>
        </motion.div>
        {/* leader lines */}
        <svg className="absolute inset-0 overflow-visible" width={W} height={H}>
          <motion.path d={`M${CX} 60V620`} stroke="#16191B" initial={false} animate={{ pathLength: ph === 2 ? 1 : 0, opacity: ph === 2 ? 1 : 0 }} transition={{ duration: 0.8, ease: EASE }} />
          {FR.map((f, i) => <motion.path key={f.id} fill="none" stroke="#2B4E86" strokeWidth="1.3" initial={false} animate={{ d: path(f, Math.min(ph, 2)), pathLength: ph === 1 || ph === 2 ? 1 : 0, opacity: ph === 1 || ph === 2 ? 1 : 0 }} transition={{ duration: 0.95, ease: EASE, delay: ph === 1 ? i * 0.08 : 0 }} />)}
          <motion.rect x={CX - 9} y={CY - 9} width="18" height="18" fill="#FFD91A" stroke="#16191B" initial={false} animate={{ scale: ph === 1 ? 1 : 0 }} transition={{ duration: 0.4, ease: EASE, delay: ph === 1 ? 0.7 : 0 }} />
        </svg>
        {FR.map((f, i) => { const [x, y, r, s, o = 1] = at(f, ph); return (
          <motion.div key={f.id} className="absolute left-0 top-0" style={{ width: f.w, height: f.h }} initial={false}
            animate={live ? { x: x - f.w / 2, y: y - f.h / 2, rotate: r, scale: s, opacity: o } : { x: x - f.w / 2 + (x < CX ? -40 : 40), y: y - f.h / 2 + 50, rotate: r * 1.8, scale: s * 0.9, opacity: 0 }}
            transition={!live ? { duration: 0 } : { duration: ph === 0 ? 1.1 : 1.15, ease: EASE, delay: ph === 1 ? 0 : i * 0.06 }}>
            <div className="h-full w-full overflow-hidden border border-ink">{f.node}</div>
            <motion.span className="absolute -top-[9px] -left-[7px] mono text-[10px]! bg-mark border border-ink px-1 leading-[16px]" initial={false} animate={{ opacity: ph === 1 || ph === 2 ? 1 : 0, scale: ph === 1 || ph === 2 ? 1 : 0.6 }} transition={{ duration: 0.3, delay: ph === 1 ? 0.5 + i * 0.08 : 0 }}>Ex. {f.ex}</motion.span>
          </motion.div>); })}
        {/* pieces not shown become citations */}
        {FR.filter((f) => f.p[2][4] === 0).map((f, i) => <motion.span key={f.id} className="absolute mono text-[11px]! bg-mark border border-ink px-1.5" style={{ left: 758, top: f.p[2][1] - 9 }} initial={false} animate={{ opacity: ph === 3 ? 1 : 0 }} transition={{ delay: ph === 3 ? 0.8 + i * 0.08 : 0, duration: 0.3 }}>Ex. {f.ex}<svg className="absolute right-full top-2 overflow-visible" width="46" height="2"><motion.path d="M46 1H0" stroke="#2B4E86" strokeWidth="1.3" initial={false} animate={{ pathLength: ph === 3 ? 1 : 0 }} transition={{ delay: ph === 3 ? 1 + i * 0.08 : 0, duration: 0.5 }} /></svg></motion.span>)}
      </div>
    </div>
    <p className="mt-5 text-[16px] min-h-[1.5em]" aria-live="off"><motion.span key={ph} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} className="inline-block">{SAY[ph]}</motion.span></p>
    <div className="mt-1 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <div className="flex gap-4 sm:gap-5" role="group" aria-label="Animation steps">{PHASES.map((p, i) => <button key={p} type="button" aria-pressed={ph === i} onClick={() => go(i)} className={clsx("text-[13px] py-2 border-b-2 transition-colors", ph === i ? "border-ink" : "border-transparent text-mute hover:text-ink")}>{p}</button>)}<button type="button" aria-label="Replay animation" className="p-2 hover:bg-mark" onClick={() => setRun(run + 1)}><RotateCcw size={15} /></button></div>
      <motion.p className="head text-[22px]" initial={false} animate={{ opacity: msg ? 1 : 0, y: msg ? 0 : 6 }} transition={{ duration: 0.6, ease: EASE }}>Understand. Build. <motion.span className="mk" initial={false} animate={{ backgroundSize: msg ? "100% 86%" : "0% 86%" }} transition={{ duration: 0.5, delay: 0.35 }}>Showcase.</motion.span></motion.p>
    </div>
  </div>;
}
export function Hero() {
  return <section className="px-5 md:px-10 xl:px-14 pt-8 lg:pt-12 pb-16 grid lg:grid-cols-12 gap-x-6 gap-y-10 items-center">
    <div className="lg:col-span-5 relative z-10">
      <h1 className="display text-[clamp(52px,6.6vw,112px)]">Your projects deserve a better story.</h1>
      <p className="mt-6 head text-[clamp(20px,1.75vw,27px)] leading-[1.25]! max-w-[25em]">Exhibit reads your tech project and drafts your <span className="mk">case study</span>, <span className="mk">resume section</span>, <span className="mk">technical report</span>, <span className="mk">slides</span> and <span className="mk">README</span>.</p>
      <p className="mt-4 text-[16px] text-graphite max-w-[36em]">Turn the things you build into the things people remember. Apps, AI models, games, robots, tools and more.</p>
      <div className="mt-7 max-w-[580px]"><RepoInput id="repo" /><p className="mt-3 text-[14px]"><a href="#how" className="lnk">Explore the Platform</a><span className="text-mute"> or </span><Link href="/signup?callbackUrl=%2Fapp%2Fanalyze" className="lnk">use a ZIP, website or images</Link></p></div>
    </div>
    <div className="lg:col-span-7"><HeroStage /></div>
  </section>;
}
