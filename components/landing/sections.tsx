"use client";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import clsx from "clsx";
import { Menu as MenuIcon, X } from "lucide-react";
import { Btn, EASE, ExTag, Logo, Tabs } from "@/components/ui";
import { Arch } from "@/components/arch";
import { EXAMPLE } from "@/lib/example";

const bk = EXAMPLE;
const pad = "px-5 md:px-10 xl:px-14";

export function Nav() {
  const { data } = useSession(); const user = data?.user;
  const [o, set] = useState(false);
  const L = [["/#how", "How it works"], ["/#kinds", "Project types"], ["/#intelligence", "Project intelligence"], ["/#create", "What you can create"], ["/#workspace", "Workspace"], ["/mentors", "Mentors"]];
  return <header className="sticky top-0 z-40 bg-paper border-b border-rule"><div className={clsx(pad, "h-16 flex items-center justify-between")}><Link href="/" aria-label="Exhibit home"><Logo /></Link>
    <nav className="hidden lg:flex gap-6 text-[14px]">{L.map(([h, t]) => <Link key={h} href={h} className="hover:underline underline-offset-8 decoration-2">{t}</Link>)}</nav>
    <div className="flex items-center gap-2">{!user && <Link href="/signin" className="lnk text-[14px] mr-2">Sign in</Link>}<Btn small kind="dark" href={user ? "/app" : "/signup"}>{user ? "Open workspace" : "Get started"}</Btn><button type="button" aria-label={o ? "Close menu" : "Open menu"} aria-expanded={o} className="lg:hidden p-2" onClick={() => set(!o)}>{o ? <X size={20} /> : <MenuIcon size={20} />}</button></div></div>
    <AnimatePresence>{o && <motion.nav initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} transition={{ duration: 0.3, ease: EASE }} className="lg:hidden overflow-hidden border-t border-rule">{L.map(([h, t]) => <Link key={h} href={h} onClick={() => set(false)} className={clsx(pad, "block py-3 head text-[22px] border-b border-rule")}>{t}</Link>)}</motion.nav>}</AnimatePresence></header>;
}

const CITED = [6, 10, 2, 13, 21, 33, 24, 27, 26];
export function How() {
  const [st, setSt] = useState(0);
  const steps = [["Understand your project", "Connect a repository, upload a ZIP, paste a web address or drop in designs. Every file is read and placed, so nothing depends on you remembering it."], ["Discover its intelligence", "Features, architecture and decisions are identified. Each finding keeps the file and line it came from, and gaps are listed as gaps."], ["Create your showcase", "Choose a format. The findings become a case study, a report or a page, and every claim still points back to its exhibit."]];
  const cell = (i: number) => { const c = CITED.indexOf(i); const col = i % 7, row = Math.floor(i / 7);
    if (st === 0) return { x: 40 + col * 62, y: 60 + row * 62, o: 1 };
    if (st === 1) return c >= 0 ? { x: 300, y: 44 + c * 46, o: 1 } : { x: 34 + col * 26, y: 110 + row * 42, o: 0.35 };
    return c >= 0 ? { x: 86, y: [150, 168, 222, 240, 258, 330, 348, 366, 384][c], o: 1 } : { x: 86 + col * 40, y: 300, o: 0 }; };
  return <section id="how" className="border-t border-ink scroll-mt-16"><div className={clsx(pad, "grid lg:grid-cols-12 gap-x-6")}>
    <div className="lg:col-span-5 order-2 lg:order-1 relative z-10">{steps.map(([t, b], i) => <motion.div key={t} onViewportEnter={() => setSt(i)} viewport={{ margin: "-48% 0px -48% 0px" }} className="lg:min-h-[78vh] py-12 lg:py-0 flex flex-col justify-center">
      <div className="flex items-baseline gap-4"><span className={clsx("display text-[30px] px-2 transition-colors duration-300", st === i && "bg-mark")}>{i + 1}</span><h3 className="display text-[clamp(38px,4.4vw,64px)]">{t}</h3></div><p className="mt-5 text-[17px] text-graphite max-w-[32em] lg:ml-14">{b}</p></motion.div>)}</div>
    <div className="lg:col-span-6 lg:col-start-7 order-1 lg:order-2"><div className="sticky top-16 lg:h-[calc(100vh-4rem)] flex items-center bg-paper max-lg:pt-10">
      <svg viewBox="0 0 520 480" className="w-full" role="img" aria-label={steps[st][0]}>
        <motion.g initial={false} animate={{ opacity: st === 0 ? 1 : 0 }}><text x="40" y="34" fontSize="13" fill="#5A6166" fontFamily="var(--f-code)">example project, 42 files</text></motion.g>
        <motion.g initial={false} animate={{ opacity: st === 2 ? 1 : 0, y: st === 2 ? 0 : 12 }} transition={{ duration: 0.6, ease: EASE, delay: st === 2 ? 0.15 : 0 }}><rect x="60" y="20" width="400" height="440" fill="#F7F8F4" stroke="#16191B" /><rect x="60" y="20" width="400" height="104" fill="#245C54" /><text x="86" y="84" fontSize="38" fill="#fff" fontFamily="var(--f-serif)" letterSpacing="-1">Shelfmark</text>{[154, 172, 190, 226, 244, 262, 334, 352, 370, 388].map((y, i) => <rect key={y} x="112" y={y} width={[300, 270, 190, 310, 280, 120, 300, 250, 310, 160][i]} height="6" fill="#C3C7C0" />)}<rect x="112" y="280" width="310" height="36" fill="none" stroke="#2B4E86" /><path d="M150 298h230" stroke="#2B4E86" /><rect x="130" y="290" width="40" height="16" fill="#F7F8F4" stroke="#16191B" /><rect x="246" y="290" width="40" height="16" fill="#F7F8F4" stroke="#16191B" /><rect x="362" y="290" width="40" height="16" fill="#F7F8F4" stroke="#16191B" /></motion.g>
        {CITED.map((f, i) => { const from = { x: 34 + (f % 7) * 26 + 18, y: 110 + Math.floor(f / 7) * 42 + 7 }; return <g key={f}><motion.path d={`M${from.x} ${from.y}C250 ${from.y} 240 ${51 + i * 46} 298 ${51 + i * 46}`} fill="none" stroke="#2B4E86" strokeWidth="1.2" initial={false} animate={{ pathLength: st === 1 ? 1 : 0, opacity: st === 1 ? 1 : 0 }} transition={{ duration: 0.8, delay: st === 1 ? 0.2 + i * 0.05 : 0, ease: EASE }} /><motion.text x="324" y={56 + i * 46} fontSize="15" fontWeight="600" fontFamily="var(--f-code)" fill="#16191B" initial={false} animate={{ opacity: st === 1 ? 1 : 0 }} transition={{ delay: st === 1 ? 0.4 + i * 0.05 : 0 }}>{["Reserve a book", "Live staff desk", "Sign-in", "Loan rules", "Test coverage", "Data history", "Waiting list", "Safe returns", "Search"][i]}</motion.text></g>; })}
        {Array.from({ length: 42 }, (_, i) => { const c = cell(i); const cited = CITED.includes(i); return <motion.rect key={i} width="14" height="14" stroke="#16191B" strokeWidth="1" initial={false} animate={{ x: c.x, y: c.y, opacity: c.o, fill: st > 0 && cited ? "#FFD91A" : "#F7F8F4", scale: st === 0 ? 2.2 : 1 }} style={{ originX: 0.5, originY: 0.5 }} transition={{ duration: 0.9, ease: EASE, delay: (i % 7) * 0.02 }} />; })}
      </svg></div></div>
  </div></section>;
}

type IT = "stack" | "features" | "arch" | "flows" | "purpose" | "insights";
export function Intelligence() {
  const [t, setT] = useState<IT>("features"); const [ex, setEx] = useState("02"); const [node, setNode] = useState("api");
  const a = bk.analysis; const x = a.exhibits.find((e) => e.id === ex)!;
  const Row = ({ title, body, e, kind }: { title: string; body: string; e?: string; kind?: string }) => <button type="button" onClick={() => e && setEx(e)} onMouseEnter={() => e && setEx(e)} className={clsx("flex w-full items-baseline justify-between gap-5 border-b border-roomline py-3.5 text-left transition-colors", e && "hover:text-mark")}><span className="min-w-0"><span className="block font-medium">{kind === "risk" && <span className="text-[#FF9B80]">Risk. </span>}{title}</span><span className="block text-[14px] text-roommute">{body}</span></span>{e && <ExTag id={e} dark on={e === ex} />}</button>;
  return <section id="intelligence" className="dark-room bg-room text-sheet scroll-mt-16"><div className={clsx(pad, "py-20 lg:py-28")}>
    <div className="grid lg:grid-cols-12 gap-6 items-end"><h2 className="display text-[clamp(44px,6vw,92px)] lg:col-span-8">It reads the project, then shows its working.</h2><p className="lg:col-span-4 text-[16px] text-roommute max-w-[34em]">An example project, analysed. Choose any finding to see the lines it rests on.</p></div>
    <div className="mt-12"><Tabs dark label="Analysis" value={t} onChange={setT} items={[{ id: "features", label: "Features" }, { id: "stack", label: "Technology" }, { id: "arch", label: "Architecture" }, { id: "flows", label: "User workflows" }, { id: "purpose", label: "Purpose" }, { id: "insights", label: "Evidence and insights" }]} /></div>
    <div className="grid lg:grid-cols-12 gap-x-10 gap-y-8 mt-6 lg:min-h-[480px]">
      <div className="lg:col-span-7"><AnimatePresence mode="wait"><motion.div key={t} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
        {t === "features" && a.features.map((f) => <Row key={f.title} {...f} e={f.ex} />)}
        {t === "stack" && a.tech.map((f) => <Row key={f.name} title={`${f.name} ${f.ver ?? ""}`} body={f.role} e={f.ex} />)}
        {t === "arch" && <><Arch a={a} dark sel={node} onSel={(n) => { setNode(n); const e = a.nodes.find((z) => z.id === n)?.ex; if (e) setEx(e); }} /><p className="mt-4 text-roommute max-w-[60ch]">{a.nodes.find((n) => n.id === node)?.detail}</p></>}
        {t === "flows" && <div className="space-y-8 pt-3">{a.flows.map((f) => <div key={f.who}><h3 className="head text-[22px] mb-3">{f.who}</h3><ol className="flex flex-wrap gap-y-2 items-center">{f.steps.map((s, i) => <li key={s} className="flex items-center text-[14px]"><span className="border border-roomline px-2.5 py-1.5">{s}</span>{i < f.steps.length - 1 && <span className="w-5 h-px bg-[#8FA9D6]" />}</li>)}</ol></div>)}</div>}
        {t === "purpose" && <div className="pt-4"><p className="head text-[clamp(28px,3vw,42px)]">{a.purpose}</p><p className="mt-5 text-roommute">For {a.audience.toLowerCase()}</p></div>}
        {t === "insights" && [...a.insights, ...a.quality].map((f) => <Row key={f.title} {...f} e={f.ex} />)}
      </motion.div></AnimatePresence></div>
      <div className="lg:col-span-5"><div className="border border-roomline lg:sticky lg:top-24"><div className="flex items-center justify-between gap-3 border-b border-roomline px-4 py-3"><span className="mono break-all">{x.file}{x.lines && <span className="text-roommute"> :{x.lines}</span>}</span><ExTag id={x.id} on /></div><AnimatePresence mode="wait"><motion.pre key={ex} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} className="mono p-4 overflow-x-auto thin leading-[1.75] min-h-[250px]">{x.code}</motion.pre></AnimatePresence><p className="border-t border-roomline px-4 py-3 text-[14px] text-roommute">{x.note}</p></div></div>
    </div></div></section>;
}

