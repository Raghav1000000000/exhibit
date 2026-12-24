"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import clsx from "clsx";
import { Btn, EASE, Logo, Toasts } from "@/components/ui";
import { Account } from "@/components/auth";
import { Unread } from "./deal";
import { useStore } from "@/lib/store";

export const NAV = [["/app", "Overview"], ["/app/projects", "My Projects"], ["/app/analyze", "Analyze"], ["/app/studio", "Report Studio"], ["/app/portfolio", "Portfolio Builder"], ["/app/insights", "Insights"], ["/app/jobs", "Job match"], ["/app/sessions", "My sessions"], ["/app/mentor", "Mentor desk"], ["/app/profile", "Profile"], ["/app/settings", "Settings"]] as const;
const isOn = (h: string, p: string) => (h === "/app" ? p === "/app" : p.startsWith(h));

export function Rail({ path }: { path: string }) {
  const { projects, folio, save, handle, inbox, admin, mentor } = useStore(); const mine = (L: readonly (readonly [string, string])[]) => L.filter(([h]) => h !== "/app/mentor" || mentor); const fresh = inbox.notes.filter((n) => !n.read).length;
  return <aside className="hidden md:flex w-[212px] shrink-0 flex-col border-r border-ink h-full">
    <Link href="/" className="px-6 h-16 flex items-center"><Logo /></Link>
    <nav aria-label="Workspace" className="mt-6 flex flex-col">{[...mine(NAV), ...(admin ? [["/app/admin", "Admin"] as const] : [])].map(([h, t]) => { const on = isOn(h, path); return <Link key={h} href={h} aria-current={on ? "page" : undefined} className={clsx("group relative flex items-center pl-6 pr-4 h-9 head text-[15px] transition-colors", on ? "text-ink" : "text-mute hover:text-ink")}>{on && <motion.span layoutId="rail" className="absolute inset-y-1.5 left-0 right-0 bg-mark" transition={{ duration: 0.4, ease: EASE }} />}<span className={clsx("relative", on && "prompt")}>{t}{handle && h === "/app/sessions" && <Unread role="learner" />}{handle && h === "/app/mentor" && <Unread role="mentor" />}{h === "/app/profile" && fresh > 0 && <span className="ml-2 bg-ink text-mark px-1.5 text-[13px]">{fresh} new</span>}</span></Link>; })}</nav>
    <div className="mt-auto px-6 pb-6">{projects.length > 0 && <p className="text-[13px] text-mute mb-2">Open projects</p>}{projects.slice(0, 4).map((p) => <Link key={p.id} href={`/app/analyze/${p.id}`} className="flex items-center gap-2 py-1 text-[14px] hover:underline underline-offset-4"><span className="h-2.5 w-2.5 shrink-0" style={{ background: p.tint }} /><span className="truncate">{p.short}</span></Link>)}<div className="mt-5 pt-4 border-t border-rule flex items-center justify-between text-[14px]"><span className="truncate">{folio.name}</span><Account compact /></div><p className="text-[13px] text-mute mt-2" aria-live="polite">{save === "saving" ? "Saving" : save === "error" ? "Not saved" : "Saved"}</p>{folio.site && handle && <Link href={`/folio/${handle}`} className="lnk text-[13px] inline-block mt-1">View portfolio</Link>}</div>
  </aside>;
}
export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname(); const [more, setMore] = useState(false); const { ready, failed, mentor } = useStore(); const mine = (L: readonly (readonly [string, string])[]) => L.filter(([h]) => h !== "/app/mentor" || mentor);
  const bar = [NAV[0], NAV[1], NAV[3], NAV[4]];
  return <div className="min-h-dvh md:flex"><a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:bg-mark focus:p-3">Skip to content</a>
    <div className="hidden md:block sticky top-0 h-dvh"><Rail path={path} /></div>
    <div className="flex-1 min-w-0">
      <header className="md:hidden sticky top-0 z-30 bg-paper border-b border-ink h-14 px-5 flex items-center justify-between"><Link href="/"><Logo /></Link><Btn small kind="primary" href="/app/analyze">Add project</Btn></header>
      <main id="main" className="px-5 md:px-10 xl:px-14 py-8 md:py-10 pb-28 md:pb-16 max-w-[1500px]"><AnimatePresence mode="wait"><motion.div key={path} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: EASE }}>{ready ? children : <div className="min-h-[60vh]">{failed && <><h1 className="display text-[48px]">Your work could not be loaded.</h1><Btn className="mt-6" kind="dark" onClick={() => location.reload()}>Try again</Btn></>}</div>}</motion.div></AnimatePresence></main>
    </div>
    <nav aria-label="Workspace" className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-ink text-sheet grid grid-cols-5 pb-[env(safe-area-inset-bottom)] dark-room">{bar.map(([h, t]) => <Link key={h} href={h} onClick={() => setMore(false)} aria-current={isOn(h, path) ? "page" : undefined} className={clsx("h-14 grid place-items-center text-[13px]", isOn(h, path) && "bg-mark text-ink font-medium")}>{t.replace("My ", "").replace("Report ", "").replace(" Builder", "")}</Link>)}<button type="button" aria-expanded={more} onClick={() => setMore(!more)} className="h-14 text-[13px]">More</button></nav>
    <AnimatePresence>{more && <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ duration: 0.35, ease: EASE }} className="md:hidden fixed inset-x-0 bottom-14 z-20 bg-sheet border-t border-ink">{mine([NAV[2], ...NAV.slice(5)]).map(([h, t]) => <Link key={h} href={h} onClick={() => setMore(false)} className="block px-5 py-4 head text-[22px] border-b border-rule">{t}</Link>)}</motion.div>}</AnimatePresence>
    <Toasts /></div>;
}
export function PageHead({ title, children, sub }: { title: string; sub?: string; children?: React.ReactNode }) {
  return <div className="flex flex-wrap items-end justify-between gap-5 mb-8"><div><h1 className="display text-[clamp(40px,4.6vw,64px)]">{title}</h1>{sub && <p className="mt-3 text-mute max-w-[60ch]">{sub}</p>}</div>{children && <div className="flex flex-wrap gap-2">{children}</div>}</div>;
}
