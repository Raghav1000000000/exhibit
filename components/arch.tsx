"use client";
import { motion } from "framer-motion";
import clsx from "clsx";
import type { Analysis } from "@/lib/data";
import { EASE } from "./ui";
const W = 760, H = 400, NW = 150, NH = 66;
export function Arch({ a, sel, onSel, dark, still }: { a: Analysis; sel?: string; onSel?: (id: string) => void; dark?: boolean; still?: boolean }) {
  const ink = dark ? "#F7F8F4" : "#16191B", line = dark ? "#8FA9D6" : "#2B4E86", bg = dark ? "#1A1E20" : "#F7F8F4", mute = dark ? "#A5ADB0" : "#5A6166";
  const at = (id: string) => { const n = a.nodes.find((n) => n.id === id)!; return [n.x / 100 * W, n.y / 100 * H]; };
  if (!a.nodes.length) return null;
  return <div className="overflow-x-auto thin"><svg viewBox={`0 0 ${W} ${H}`} className={clsx("block w-full", !still && "min-w-[560px]")} role="group" aria-label="Architecture diagram">
    {a.edges.map(([f, t, l], i) => { const [x1, y1] = at(f), [x2, y2] = at(t); const vert = Math.abs(x1 - x2) < 10; const s = x2 > x1 ? 1 : -1;
      const p1 = vert ? [x1, y1 + (y2 > y1 ? NH / 2 : -NH / 2)] : [x1 + s * NW / 2, y1], p2 = vert ? [x2, y2 + (y2 > y1 ? -NH / 2 : NH / 2)] : [x2 - s * NW / 2, y2], mx = (p1[0] + p2[0]) / 2;
      const d = vert ? `M${p1}L${p2}` : `M${p1}L${mx} ${p1[1]}L${mx} ${p2[1]}L${p2}`; const on = sel === f || sel === t;
      const ang = vert ? (y2 > y1 ? 90 : -90) : s > 0 ? 0 : 180; const lx = vert ? p1[0] + 8 : p1[1] === p2[1] ? mx : (p2[0] + mx) / 2 + 0, ly = vert ? (p1[1] + p2[1]) / 2 + 4 : p2[1] - 7;
      return <g key={i}><motion.path d={d} fill="none" stroke={line} strokeWidth={on ? 2.5 : 1.4} initial={still ? false : { pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }} transition={{ duration: 0.8, delay: 0.1 + i * 0.1, ease: EASE }} /><path d="M0 0l-9-4.5v9z" fill={line} transform={`translate(${p2}) rotate(${ang})`} /><text x={lx} y={ly} fontSize="11" fill={mute} stroke={bg} strokeWidth="4" paintOrder="stroke" textAnchor={vert ? "start" : "middle"} fontFamily="var(--f-code)">{l}</text></g>; })}
    {a.nodes.map((n) => { const x = n.x / 100 * W - NW / 2, y = n.y / 100 * H - NH / 2, on = sel === n.id;
      return <g key={n.id} transform={`translate(${x} ${y})`} {...(onSel ? { role: "button", tabIndex: 0, "aria-pressed": on, "aria-label": n.label, onClick: () => onSel(n.id), onKeyDown: (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSel(n.id); } } } : {})}><rect width={NW} height={NH} fill={on ? "#FFD91A" : bg} stroke={ink} strokeWidth="1.2" style={{ transition: "fill .2s" }} /><text x="14" y="29" fontSize="16" fontWeight="600" fill={on ? "#16191B" : ink} fontFamily="var(--f-code)">{n.label}</text><text x="14" y="49" fontSize="11.5" fill={on ? "#16191B" : mute} fontFamily="var(--f-code)">{n.sub}</text></g>; })}
  </svg></div>;
}
