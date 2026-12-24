"use client";
import { motion } from "framer-motion";
import clsx from "clsx";
import { EASE } from "./ui";

/* An empty frame and its wall label. The frame closes one corner per completed step, and the label takes the visitor's name. */
export function Scene({ name, done, repo, total }: { name: string; done: number; repo: string; total: number }) {
  const C = [["M2 60V2H60", "left-0 top-0"], ["M0 2H58V60", "right-0 top-0"], ["M58 0V58H0", "right-0 bottom-0"], ["M2 0V58H60", "left-0 bottom-0"]]; const on = (i: number) => done / total >= (i + 1) / 4;
  const F: [string, string, number, number, number, React.ReactNode][] = [
    ["a", "left-[8%] top-[9%] w-[84%] h-[17%]", -60, -46, -9, <div key="a" className="h-full bg-[#245C54] px-[5%] flex items-center font-serif text-white text-[clamp(20px,2.7vw,42px)] tracking-[-.03em] truncate">{repo || "Your project"}</div>],
    ["b", "left-[8%] top-[30%] w-[52%] h-[31%]", -80, 20, 7, <svg key="b" viewBox="0 0 200 120" preserveAspectRatio="none" className="h-full w-full bg-[#EDF1EC]"><rect width="200" height="26" fill="#245C54" />{["#C86B3C", "#2E6E8E", "#D8B24A", "#6B4E71", "#3F7D6B", "#A23E48"].map((c, i) => <rect key={c} x={14 + (i % 3) * 60} y={38 + Math.floor(i / 3) * 40} width="50" height="30" fill={c} />)}</svg>],
    ["c", "left-[64%] top-[30%] w-[28%] h-[31%]", 70, -30, 10, <pre key="c" className="h-full bg-[#333B3F] text-[#E4E8E7] p-[8%] text-[clamp(7px,.72vw,11px)] leading-[1.6] font-mono overflow-hidden">{"await db\n .transaction(\n  async tx => {\n   close(loan)\n   release(copy)\n  })"}</pre>],
    ["d", "left-[8%] top-[65%] w-[40%] h-[24%]", -50, 60, -6, <svg key="d" viewBox="0 0 160 80" className="h-full w-full bg-sheet"><path d="M50 22h60M130 34v14M110 60H50" stroke="#2B4E86" strokeWidth="1.5" />{[[6, 10], [110, 10], [110, 48], [6, 48]].map(([x, y]) => <rect key={`${x}${y}`} x={x} y={y} width="44" height="24" fill="#E7E9E4" stroke="#16191B" />)}</svg>],
    ["e", "left-[52%] top-[65%] w-[40%] h-[24%]", 60, 50, 8, <div key="e" className="h-full bg-sheet p-[6%] flex flex-col justify-between">{[96, 88, 100, 60].map((w, i) => <span key={i} className={clsx("block h-[7px]", i === 1 ? "bg-mark" : "bg-rule")} style={{ width: `${w}%` }} />)}</div>]];
  return <div aria-hidden className="w-full max-w-[560px]">
    <div className="relative aspect-[5/4.6] p-[3%]">{C.map(([d, pos], i) => <svg key={pos} className={clsx("absolute", pos)} width="60" height="60"><path d={d} fill="none" stroke="#3A4145" strokeWidth="3" /><motion.path d={d} fill="none" stroke="#FFD91A" strokeWidth="4" initial={false} animate={{ pathLength: on(i) ? 1 : 0, opacity: on(i) ? 1 : 0 }} transition={{ duration: 0.5, ease: EASE }} /></svg>)}
      <div className="relative h-full w-full">{F.map(([k, pos, x, y, r, n], i) => { const s = Math.max(0, 1 - done / total) * 0.22; return <motion.div key={k} className={clsx("absolute overflow-hidden", pos)} initial={{ x: x * 2.4, y: y * 2, rotate: r * 2.4, opacity: 0 }} animate={{ x: x * s, y: y * s, rotate: r * s * 2, opacity: 1 }} transition={{ duration: 1.1, delay: done ? 0 : 0.15 + i * 0.1, ease: EASE }}>{n}</motion.div>; })}</div></div>
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9, duration: 0.6, ease: EASE }} className="mt-6 ml-[3%] w-[270px] max-w-full bg-sheet text-ink px-5 py-4"><p className="head text-[24px] truncate">{name || "Your name"}</p><p className="font-serif italic text-[19px] truncate">{repo || "Untitled project"}, {new Date().getFullYear()}</p><p className="mt-2 text-[12.5px] text-graphite leading-snug">Code, screens and evidence, arranged as a page.</p></motion.div>
  </div>;
}
