"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import clsx from "clsx";
import { ArrowLeft, FileText, GitBranch, Globe, Image as Img, PenLine, Archive } from "lucide-react";
import { CATEGORIES, SOURCES } from "@/lib/data";
import { parseRepo } from "@/lib/intake";
import { read } from "@/lib/read";
import { useStore } from "@/lib/store";
import { Btn, EASE } from "@/components/ui";

const ICON = { github: GitBranch, zip: Archive, url: Globe, design: Img, docs: FileText, manual: PenLine };
type S = (typeof SOURCES)[number]["id"];
const STEPS = ["Source", "Details", "Category", "Review"];

export function Import() {
  const sp = useSearchParams(); const r = useRouter(); const { projects, addProject, toast } = useStore();
  const q = SOURCES.find((x) => x.id === sp.get("source"))?.id ?? null;
  const [src, setSrc] = useState<S | null>(q); const [step, setStep] = useState(q ? 1 : 0);
  const [f, setF] = useState({ title: "", blurb: "", problem: "", decision: "", role: "", ref: (q === "github" && sp.get("ref")) || "" }); const up = (k: keyof typeof f) => (e: { target: { value: string } }) => { setF({ ...f, [k]: e.target.value }); setErr(""); };
  const [cat, setCat] = useState(""); const [files, setFiles] = useState<File[]>([]); const [err, setErr] = useState("");
  const [run, setRun] = useState<{ label: string; done: number; total: number; log: string[] } | null>(null); const alive = useRef(true); useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const s = SOURCES.find((x) => x.id === src);
  const take = (l: File[]) => { if (!l.length) return; setFiles(src === "zip" ? l.slice(0, 1) : l.slice(0, 12)); if (!f.title && src !== "design") setF({ ...f, title: l[0].name.replace(/\.[^.]+$/, "").replace(/[-_]/g, " ") }); setErr(""); };
  const next = () => {
    if (step === 1) {
      if (src === "github" && !parseRepo(f.ref)) return setErr("Enter a repository link, such as github.com/owner/name.");
      if (src === "url" && !/^(https?:\/\/)?[\w-]+(\.[\w-]+)+/.test(f.ref.trim())) return setErr("Enter a full web address, such as example.com.");
      if ((src === "zip" || src === "design" || src === "docs") && !files.length) return setErr("Add at least one file.");
      if (src === "manual" && !f.blurb.trim()) return setErr("Say what the project does.");
      if (!f.title.trim()) { if (src === "github") setF({ ...f, title: parseRepo(f.ref)!.repo.replace(/[-_]/g, " ") }); else return setErr("Give the project a name."); }
    }
    if (step === 2 && !cat) return setErr("Choose the closest category.");
    setErr(""); setStep(step + 1);
  };
  const begin = async () => {
    const log: string[] = []; const say = (label: string, done = 0, total = 0) => { if (!alive.current) return; log.unshift(label); setRun({ label, done, total, log: log.slice(0, 8) }); };
    setErr(""); say("Starting");
    try {
      const base = { title: f.title.trim(), category: cat, blurb: f.blurb.trim(), problem: f.problem.trim(), decision: f.decision.trim(), source: s!.name, origin: { kind: src!, ref: f.ref.trim() || files.map((x) => x.name).join(", ") }, shots: [] as string[] };
      const p = await read(src!, f.ref, files, base, say);
      if (!alive.current) return;
      const id = addProject({ ...p, role: f.role.trim(), own: { blurb: base.blurb, problem: base.problem, decision: base.decision } }); toast(`${base.title} is ready`); r.push(`/app/analyze/${id}`);
    } catch (e) { if (alive.current) { setRun(null); setErr((e as Error).message || "The project could not be read."); } }
  };
  if (run) return <div className="max-w-[760px]" aria-live="polite"><h1 className="display text-[clamp(44px,6vw,84px)]">Reading {f.title}</h1><div className="mt-10 h-3 border border-ink"><motion.div className="h-full bg-mark" initial={false} animate={{ width: run.total ? `${(run.done / run.total) * 100}%` : "6%" }} transition={{ duration: 0.2 }} /></div><p className="mono mt-3 truncate">{run.label}{run.total ? ` (${run.done} of ${run.total})` : ""}</p><ul className="mt-8">{run.log.slice(1).map((l, i) => <li key={i + l} className="mono text-mute border-t border-rule py-2 truncate">{l}</li>)}</ul></div>;
  const zone = (accept: string, t: string) => <label htmlFor="file" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); take([...e.dataTransfer.files]); }} className="block border-2 border-dashed border-ink bg-sheet p-8 md:p-12 hover:bg-white focus-within:outline-2 focus-within:outline-blueprint"><span className="head text-[24px] block">{t}</span><span className="text-mute text-[14px]">Drop here or choose from your computer.</span><input id="file" type="file" multiple={src !== "zip"} accept={accept} className="sr-only" onChange={(e) => take([...(e.target.files ?? [])])} />{files.length > 0 && <ul className="mt-5 mono space-y-1">{files.map((x) => <li key={x.name}><span className="mk">{x.name}</span></li>)}</ul>}</label>;
  const area = (id: string, l: string, k: "blurb" | "problem" | "decision", opt = true) => <label className="block"><span className="block text-[14px] mb-1.5">{l} {opt && <span className="text-mute">(optional)</span>}</span><textarea id={id} rows={2} maxLength={1200} className="field" value={f[k]} onChange={up(k)} /></label>;
  return <>
    <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-ink pb-3 mb-10"><ol className="flex gap-5 text-[14px]">{STEPS.map((t, i) => <li key={t}><button type="button" disabled={i >= step} aria-current={i === step ? "step" : undefined} onClick={() => setStep(i)} className={clsx("py-1", i === step ? "mk font-medium" : i < step ? "lnk" : "text-mute")}>{t}</button></li>)}</ol>{step > 0 && <button type="button" onClick={() => { setErr(""); setStep(step - 1); }} className="inline-flex items-center gap-1.5 text-[14px] lnk"><ArrowLeft size={14} />Back</button>}</div>
    <AnimatePresence mode="wait"><motion.div key={step} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.28, ease: EASE }}>
      {step === 0 && <><h1 className="display text-[clamp(44px,6vw,84px)] max-w-[11em]">What have you built?</h1><p className="mt-4 text-mute max-w-[56ch]">Start with whatever you have. More material means more evidence.</p>
        <ul className="mt-10 grid lg:grid-cols-2 gap-x-12 border-t border-ink">{SOURCES.map((x) => { const I = ICON[x.id]; return <li key={x.id}><button type="button" onClick={() => { setSrc(x.id); setFiles([]); setF({ ...f, ref: "" }); setErr(""); setStep(1); }} className="group grid w-full grid-cols-[40px_1fr_auto] items-center gap-4 border-b border-rule py-5 text-left hover:bg-mark transition-colors px-2"><I size={24} strokeWidth={1.5} /><span><span className="head text-[24px] block">{x.name}</span><span className="text-[14px] text-mute group-hover:text-ink">{x.hint}</span></span><span className="hidden sm:block text-[13px] text-mute group-hover:text-ink">{x.gives}</span></button></li>; })}</ul>
        {projects.length > 0 && <section className="mt-14"><h2 className="head text-[22px] border-b border-ink pb-2">Already added</h2>{projects.map((p) => <Link key={p.id} href={`/app/analyze/${p.id}`} className="flex justify-between gap-3 border-b border-rule py-3 hover:bg-sheet"><span className="font-medium">{p.title}</span><span className="text-[13px] text-mute">{p.updated}</span></Link>)}</section>}</>}
      {step === 1 && s && <><h1 className="display text-[clamp(40px,4.8vw,64px)]">{s.name}</h1><p className="mt-3 text-mute mb-8">{s.hint}</p><div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-2 gap-x-14 gap-y-8"><div>
        {(src === "github" || src === "url") && <label className="block"><span className="text-[14px] block mb-1.5">{src === "github" ? "Repository link" : "Web address"}</span><input id="ref" className="field mono text-[16px]!" placeholder={src === "github" ? "github.com/owner/name" : "example.com"} value={f.ref} onChange={up("ref")} /></label>}
        {src === "zip" && zone(".zip", "Add a ZIP of the project")}{src === "design" && zone("image/png,image/jpeg,image/webp", "Add screens or designs")}{src === "docs" && zone(".md,.txt", "Add documents")}{src === "manual" && area("blurb", "What does it do?", "blurb", false)}
        <label className="block mt-6"><span className="text-[14px] block mb-1.5">Project name</span><input id="title" maxLength={80} className="field text-[18px]!" value={f.title} onChange={up("title")} placeholder={src === "github" ? "Uses the repository name if left blank" : ""} /></label></div>
        <div className="space-y-5">{src !== "manual" && area("blurb", "What does it do, in one line?", "blurb")}{area("problem", "What problem does it solve, and for whom?", "problem")}{area("decision", "Which decision are you proudest of?", "decision")}<label className="block"><span className="block text-[14px] mb-1.5">Your role <span className="text-mute">(optional)</span></span><input id="role" maxLength={80} className="field" value={f.role} onChange={up("role")} /></label></div></div></>}
      {step === 2 && <><h1 className="display text-[clamp(40px,4.8vw,64px)]">What kind of project is it?</h1><div role="radiogroup" aria-label="Category" className="mt-9 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">{CATEGORIES.map((c) => <button key={c} type="button" role="radio" aria-checked={cat === c} onClick={() => { setCat(c); setErr(""); }} className={clsx("border border-ink p-5 text-left head text-[22px] transition-colors", cat === c ? "bg-mark" : "bg-sheet hover:bg-white")}>{c}</button>)}</div></>}
      {step === 3 && s && <div className="max-w-[680px]"><h1 className="display text-[clamp(40px,4.8vw,64px)]">{f.title}</h1><dl className="mt-8 border-t border-ink">{[["Source", s.name], ["Category", cat], ["Material", f.ref || files.map((x) => x.name).join(", ") || "Your description"]].map(([k, v]) => <div key={k} className="grid sm:grid-cols-[140px_1fr] gap-x-4 border-b border-rule py-3"><dt className="text-mute">{k}</dt><dd className="break-words">{v}</dd></div>)}</dl></div>}
    </motion.div></AnimatePresence>
    {err && <p role="alert" className="mt-6 text-alert font-medium">{err}</p>}
    {step > 0 && <div className="mt-8">{step < 3 ? <Btn kind="dark" onClick={next}>Continue</Btn> : <Btn kind="primary" onClick={begin}>Start analysis</Btn>}</div>}
  </>;
}
