"use client";
import Link from "next/link";
import clsx from "clsx";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useId, useRef, useState } from "react";
import { X } from "lucide-react";
import type { Level } from "@/lib/data";
import { useStore } from "@/lib/store";

export const EASE = [0.22, 1, 0.36, 1] as const;
export function Logo({ className }: { className?: string }) {
  return <span className={clsx("inline-flex items-center gap-2", className)}>
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden><path d="M1 6V1h5M14 1h5v5M19 14v5h-5M6 19H1v-5" fill="none" stroke="currentColor" strokeWidth="1.6" /><rect x="5.5" y="5.5" width="9" height="9" fill="#FFD91A" /></svg>
    <span className="head text-[18px] lowercase" aria-label="Exhibit">exhibit<span className="cursor" aria-hidden /></span></span>;
}
const kinds = { primary: "bg-mark text-ink hover:bg-ink hover:text-mark border border-mark hover:border-ink", outline: "border border-current hover:bg-ink hover:text-sheet hover:border-ink", dark: "bg-ink text-sheet border border-ink hover:bg-graphite", quiet: "border border-transparent hover:border-current" };
type BP = { kind?: keyof typeof kinds; href?: string; small?: boolean; className?: string; children: React.ReactNode } & React.ButtonHTMLAttributes<HTMLButtonElement>;
export function Btn({ kind = "outline", href, small, className, children, ...r }: BP) {
  const c = clsx("inline-flex items-center justify-center gap-2 font-medium whitespace-nowrap transition-colors duration-200 disabled:opacity-40 disabled:pointer-events-none", small ? "px-3 h-9 text-[13px]" : "px-5 h-12 text-[15px]", kinds[kind], className);
  return href ? <Link href={href} className={c}>{children}</Link> : <button type="button" className={c} {...r}>{children}</button>;
}
export function ExTag({ id, on, onClick, dark }: { id: string; on?: boolean; onClick?: () => void; dark?: boolean }) {
  const c = clsx("mono text-[11px]! px-1.5 py-0.5 border whitespace-nowrap transition-colors", on ? "bg-mark text-ink border-mark" : dark ? "border-roomline text-roommute" : "border-rule text-graphite", onClick && "hover:bg-mark hover:text-ink hover:border-mark");
  return onClick ? <button type="button" onClick={onClick} aria-label={`Show exhibit ${id}`} className={c}>Ex. {id}</button> : <span className={c}>Ex. {id}</span>;
}
export function Tabs<T extends string>({ items, value, onChange, dark, label }: { items: { id: T; label: string }[]; value: T; onChange: (v: T) => void; dark?: boolean; label: string }) {
  const u = useId();
  return <div role="tablist" aria-label={label} className={clsx("flex gap-6 overflow-x-auto noscroll border-b", dark ? "border-roomline" : "border-rule")}
    onKeyDown={(e) => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!d) return; const i = items.findIndex((x) => x.id === value); const n = (i + d + items.length) % items.length; onChange(items[n].id); (e.currentTarget.children[n] as HTMLElement).focus(); }}>
    {items.map((t) => <button key={t.id} role="tab" aria-selected={t.id === value} tabIndex={t.id === value ? 0 : -1} onClick={() => onChange(t.id)} className={clsx("relative py-3 whitespace-nowrap text-[15px] transition-colors", t.id === value ? "" : dark ? "text-roommute hover:text-white" : "text-mute hover:text-ink")}>
      {t.label}{t.id === value && <motion.span layoutId={u} className={clsx("absolute inset-x-0 -bottom-px h-[3px]", dark ? "bg-mark" : "bg-ink")} transition={{ duration: 0.35, ease: EASE }} />}</button>)}
  </div>;
}
export function Menu({ label, children, kind = "outline", align = "right" }: { label: React.ReactNode; children: (close: () => void) => React.ReactNode; kind?: keyof typeof kinds; align?: "left" | "right" }) {
  const [o, set] = useState(false); const [side, setSide] = useState(align); const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!o) return; const c = (e: Event) => { if (!ref.current?.contains(e.target as globalThis.Node)) set(false); }; const k = (e: KeyboardEvent) => { if (e.key === "Escape") { set(false); ref.current?.querySelector("button")?.focus(); } }; document.addEventListener("pointerdown", c); document.addEventListener("keydown", k); return () => { document.removeEventListener("pointerdown", c); document.removeEventListener("keydown", k); }; }, [o]);
  return <div ref={ref} className="relative"><Btn small kind={kind} aria-expanded={o} aria-haspopup="true" onClick={() => { const r = ref.current?.getBoundingClientRect(); if (r) { const w = document.documentElement.clientWidth; setSide(align === "right" && r.right < 250 ? "left" : align === "left" && r.left + 250 > w ? "right" : align); } set(!o); }}>{label}<span aria-hidden className="text-[10px]">▾</span></Btn>
    <AnimatePresence>{o && <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }} className={clsx("absolute z-40 mt-1 w-60 max-w-[80vw] bg-sheet border border-ink text-ink", side === "right" ? "right-0" : "left-0")}>{children(() => set(false))}</motion.div>}</AnimatePresence></div>;
}
export function MItem({ children, note, on, onClick }: { children: React.ReactNode; note?: string; on?: boolean; onClick: () => void }) {
  return <button type="button" onClick={onClick} className="flex w-full items-baseline justify-between gap-3 px-3 py-2.5 text-left text-[14px] hover:bg-mark border-b border-rule last:border-0"><span>{children}</span><span className="mono text-[11px]! text-mute">{on ? "Current" : note}</span></button>;
}
export function Dialog({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; if (!d) return; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); }, [open]);
  return <dialog ref={ref} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()} aria-label={title} className="m-auto w-[640px] max-w-[calc(100vw-32px)] max-h-[85vh] bg-sheet text-ink border border-ink p-0 backdrop:bg-ink/60">
    <div className="flex items-center justify-between border-b border-ink px-5 py-3"><h2 className="head text-[20px]">{title}</h2><button type="button" aria-label="Close" className="p-1.5 hover:bg-mark" onClick={onClose}><X size={18} /></button></div><div className="p-5">{open && children}</div></dialog>;
}
export const LV = ["Missing", "Partial", "Ready"];
export function LevelCell({ v, label }: { v: Level; label: string }) {
  return <span role="img" aria-label={`${label}: ${LV[v]}`} title={`${label}: ${LV[v]}`} className="relative block h-7 w-full border border-ink overflow-hidden" style={{ background: v === 2 ? "#FFD91A" : "transparent" }}>{v === 1 && <span className="absolute inset-y-0 left-0 w-1/2 bg-mark border-r border-ink" />}{v === 0 && <svg className="absolute inset-0 h-full w-full" preserveAspectRatio="none" viewBox="0 0 10 10" aria-hidden><path d="M0 10L10 0" stroke="#C3C7C0" vectorEffect="non-scaling-stroke" /></svg>}</span>;
}
export function Toasts() {
  const { toasts } = useStore();
  return <div role="status" aria-live="polite" className="fixed z-50 bottom-20 md:bottom-6 right-4 md:right-6 flex flex-col gap-2 max-w-[min(380px,calc(100vw-32px))]"><AnimatePresence>{toasts.map((t) => <motion.div key={t.id} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="bg-ink text-sheet px-4 py-3 text-[14px] border-l-[6px] border-mark">{t.m}</motion.div>)}</AnimatePresence></div>;
}
export function Switch({ on, onChange, label, hint }: { on: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className="flex w-full items-center justify-between gap-4 py-3 text-left border-b border-rule"><span><span className="block text-[15px]">{label}</span>{hint && <span className="block text-[13px] text-mute">{hint}</span>}</span><span className={clsx("relative h-6 w-11 shrink-0 border border-ink transition-colors", on ? "bg-mark" : "bg-transparent")}><span className={clsx("absolute top-0.5 h-[18px] w-[18px] bg-ink transition-[left] duration-200", on ? "left-[22px]" : "left-0.5")} /></span></button>;
}
export function Mark({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  return <motion.span className="mk" initial={{ backgroundSize: "0% 86%" }} whileInView={{ backgroundSize: "100% 86%" }} viewport={{ once: true, margin: "-12% 0px" }} transition={{ duration: 0.5, delay, ease: EASE }}>{children}</motion.span>;
}
