"use client";
import Link from "next/link";
import clsx from "clsx";
import { motion } from "framer-motion";
import type { Project } from "@/lib/data";
import type { Post, Profile } from "@/lib/profile";
import type { Folio } from "@/lib/store";
import { Shot } from "./shots";
import { Arch } from "./arch";
import { EASE } from "./ui";

const cover = (p: Project, f: Folio) => (p.shots.includes(f.cover[p.id]) ? f.cover[p.id] : p.shots[0]);
const E = ({ children, to }: { children: React.ReactNode; to?: string }) => to ? <Link href={to}>{children}</Link> : <>{children}</>;

/* Published work uses container widths (@container) so the builder can show it at phone size. */
export function ProjectPage({ p, f, preview, handle = "" }: { p: Project; f: Folio; preview?: boolean; handle?: string }) {
  const tx = (k: "summary" | "problem" | "approach" | "engineering" | "outcome") => p.text[k].plain; const [c, ...rest] = [cover(p, f), ...p.shots.filter((s) => s !== cover(p, f))];
  const Body = ({ h, children }: { h: string; children: string }) => !children ? null : <section className="grid @3xl:grid-cols-[1fr_2fr] gap-x-10 gap-y-3"><h2 className="italic text-[28px] leading-tight">{h}</h2><p className="text-[clamp(19px,2.4cqw,25px)] leading-[1.5] max-w-[32em]">{children}</p></section>;
  return <article className="@container bg-white text-[#14171a] font-serif">
    <header className="text-white px-[6cqw] pt-8 pb-[7cqw]" style={{ background: p.tint }}>
      <div className="flex justify-between text-[16px]"><E to={preview || !f.site ? undefined : `/folio/${handle}`}>{f.name}</E><span>{p.year}</span></div>
      <h1 className="mt-[8cqw] text-[clamp(44px,10.5cqw,150px)] leading-[.92] tracking-[-.04em] text-balance">{p.title}</h1>
      <p className="mt-8 text-[clamp(20px,2.7cqw,34px)] leading-[1.3] max-w-[26em]">{tx("summary")}</p>
    </header>
    {f.shots && c && <motion.figure initial={preview ? false : { y: 40 }} animate={{ y: 0 }} transition={{ duration: 0.9, ease: EASE }} className="px-[6cqw] -mt-[3.5cqw]"><Shot id={c} className={clsx("block w-full border border-white", f.style === "visual" ? "aspect-[16/8]" : "aspect-[3/2]")} /></motion.figure>}
    <div className="px-[6cqw] py-[7cqw] space-y-[6cqw]">
      {f.style === "spec" && <dl className="grid grid-cols-2 @3xl:grid-cols-4 border-y border-[#14171a] py-5 gap-y-4 text-[17px]">{[["Role", p.role], ["Type", p.category], ["Year", p.year], ["Built with", p.stack.slice(0, 3).join(", ")]].filter((x) => x[1]).map(([k, v]) => <div key={k}><dt className="italic text-[#555]">{k}</dt><dd>{v}</dd></div>)}</dl>}
      <Body h="The problem">{tx("problem")}</Body>
      {f.style !== "visual" && <Body h="The approach">{tx("approach")}</Body>}
      {f.style === "essay" && p.analysis.purpose && p.analysis.purpose !== tx("summary") && <blockquote className="text-[clamp(32px,5.4cqw,78px)] leading-[1.06] tracking-[-.025em] text-balance max-w-[17em]" style={{ color: p.tint }}>{p.analysis.purpose}</blockquote>}
      {f.shots && rest.length > 0 && <div className={clsx("grid gap-5", f.style === "visual" && "@3xl:grid-cols-2")}>{rest.map((s) => <figure key={s}><Shot id={s} /></figure>)}{f.style === "visual" && <figure><Shot id={c} /></figure>}</div>}
      {f.tech && <><Body h="How it works">{tx("engineering")}</Body>{p.analysis.nodes.length > 1 && <figure className="border-t border-[#14171a] pt-6"><Arch a={p.analysis} still /><figcaption className="mt-3 text-[14px] italic text-[#555]">The main parts</figcaption></figure>}</>}
      {f.tech && f.style === "spec" && <table className="w-full text-[17px]"><tbody>{p.analysis.tech.map((x) => <tr key={x.name} className="border-t border-[#ccc] align-top"><td className="py-2.5 pr-4">{x.name} {x.ver}</td><td className="py-2.5 text-[#444]">{x.role}</td></tr>)}</tbody></table>}
      <Body h="Where it stands">{tx("outcome")}</Body>
    </div>
    <footer className="border-t border-[#14171a] px-[6cqw] py-8 flex flex-wrap justify-between gap-4 text-[17px]"><span>{f.name}</span><E to={preview || !f.site ? undefined : `/folio/${handle}`}>{f.site && <span className="italic underline underline-offset-4">All projects</span>}</E></footer>
  </article>;
}
export function FolioPage({ f, projects, preview, onOpen, handle = "", who }: { f: Folio; who?: Profile; projects: Project[]; preview?: boolean; onOpen?: (id: string) => void; handle?: string }) {
  const L = f.order.map((id) => projects.find((p) => p.id === id)!).filter((p) => p && !f.hidden.includes(p.id));
  const W = ({ p, children, className }: { p: Project; children: React.ReactNode; className?: string }) => preview ? <button type="button" onClick={() => onOpen?.(p.id)} className={clsx("block w-full text-left", className)}>{children}</button> : <Link href={`/p/${handle}/${p.id}`} className={clsx("block", className)}>{children}</Link>;
  return <div className="@container bg-white text-[#14171a] font-serif min-h-full">
    <header className="px-[6cqw] pt-8 pb-[6cqw]"><div className="flex justify-between text-[17px]"><span>{f.name}</span><span className="italic">{who?.status || "Selected work"}</span></div>
      <h1 className={clsx("mt-[7cqw] tracking-[-.035em] leading-[1] text-balance max-w-[15em]", f.template === "index" ? "text-[clamp(30px,4.6cqw,62px)]" : "text-[clamp(38px,8cqw,118px)]")}>{f.line || (preview ? "Your opening line" : f.name)}</h1><p className="mt-6 text-[clamp(18px,2cqw,23px)] leading-[1.5] max-w-[32em] text-[#3a3f43]">{f.about || (preview ? "A sentence or two about you." : "")}</p></header>
    {!L.length && <p className="px-[6cqw] pb-20 italic text-[22px]">No projects selected yet.</p>}
    {f.template === "monograph" && L.map((p) => <W key={p.id} p={p} className="text-white group"><div className="grid @3xl:grid-cols-2 gap-x-10 gap-y-8 px-[6cqw] py-[6cqw] items-center" style={{ background: p.tint }}><div><h2 className="text-[clamp(36px,6cqw,86px)] leading-[.96] tracking-[-.03em] text-balance">{p.title}</h2><p className="mt-5 text-[19px] leading-[1.45] max-w-[28em]">{p.blurb}</p>{f.tech && <p className="mt-5 italic text-[17px]">{p.stack.join(", ")}</p>}</div>{f.shots && cover(p, f) && <div className="overflow-hidden border border-white"><div className="transition-transform duration-700 ease-settle group-hover:scale-[1.03]"><Shot id={cover(p, f)} /></div></div>}</div></W>)}
    {f.template === "index" && <div className="px-[6cqw] pb-[8cqw]">{L.map((p) => <W key={p.id} p={p} className="group border-t border-[#14171a] py-5"><div className="grid grid-cols-[1fr_auto] @3xl:grid-cols-[2fr_2fr_auto] gap-x-8 gap-y-2 items-baseline"><span className="text-[clamp(26px,3.6cqw,48px)] leading-[1.02] tracking-[-.02em] group-hover:italic">{p.title}</span><span className="text-[17px] text-[#444] max-@3xl:col-span-2 max-@3xl:row-start-2">{p.blurb}{f.tech && <span className="block italic mt-1">{p.stack.join(", ")}</span>}</span><span className="text-[17px]">{p.year}</span></div>{f.shots && p.shots.length > 0 && <div className="mt-4 grid grid-cols-3 gap-3 max-w-[560px]">{p.shots.map((s) => <Shot key={s} id={s} />)}</div>}</W>)}</div>}
    {f.template === "contact" && <div className="px-[6cqw] pb-[8cqw] grid @3xl:grid-cols-6 gap-x-5 gap-y-9">{L.flatMap((p) => (p.shots.length ? p.shots.slice(0, 4) : [""]).map((s, j) => ({ p, s, j }))).map(({ p, s, j }, i) => <W key={p.id + s} p={p} className={[0, 3].includes(i % 4) ? "@3xl:col-span-4" : "@3xl:col-span-2 self-end"}>{f.shots && s ? <Shot id={s} /> : <div className="aspect-[3/2]" style={{ background: p.tint }} />}<div className="mt-2 text-[17px]">{p.short}<span className="italic text-[#555]">{j === 0 && f.tech ? p.stack[0] && `, ${p.stack[0]}` : ""}</span></div></W>)}</div>}
    {who && <About f={f} w={who} />}
    <footer className="px-[6cqw] py-8 border-t border-[#14171a] flex justify-between text-[17px]"><span>{f.name}</span><span className="italic">{new Date().getFullYear()}</span></footer>
  </div>;
}
function About({ f, w }: { f: Folio; w: Profile }) {
  const links = [["GitHub", w.links.github], ["LinkedIn", w.links.linkedin], ["Website", w.links.website]].filter((x) => x[1]); if (!w.photo && !w.headline && !w.skills.length && !w.work.length && !w.study.length && !links.length && !w.email && !w.location) return null;
  const L = ({ h, P }: { h: string; P: Post[] }) => !P.length ? null : <section className="grid @3xl:grid-cols-[1fr_2fr] gap-x-10 gap-y-4"><h2 className="italic text-[28px] leading-tight">{h}</h2><ul>{P.map((x, i) => <li key={i} className="border-t border-[#ccc] py-4 grid @3xl:grid-cols-[1fr_auto] gap-x-6"><span className="text-[20px]">{[x.title, x.place].filter(Boolean).join(", ")}</span><span className="text-[17px] text-[#555]">{x.from && x.to ? `${x.from} to ${x.to}` : x.from ? `${x.from} to now` : x.to}</span>{x.note && <span className="text-[17px] text-[#444] @3xl:col-span-2 mt-1 max-w-[36em] whitespace-pre-wrap">{x.note}</span>}</li>)}</ul></section>;
  return <div className="px-[6cqw] py-[6cqw] border-t border-[#14171a] space-y-[5cqw]"><section className="grid @3xl:grid-cols-[1fr_2fr] gap-x-10 gap-y-6">{w.photo ? <img src={w.photo} alt={f.name} className="w-[220px] max-w-full aspect-square object-cover" /> : <h2 className="italic text-[28px] leading-tight">About</h2>}<div><p className="text-[clamp(26px,3.6cqw,48px)] leading-[1.1] tracking-[-.02em] text-balance">{w.headline || f.name}</p>{w.location && <p className="mt-3 text-[19px] text-[#555]">{w.location}</p>}<p className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-[19px]">{w.email && <a className="underline underline-offset-4" href={`mailto:${w.email}`}>{w.email}</a>}{links.map(([t, u]) => <a key={t} className="underline underline-offset-4" href={u} target="_blank" rel="noopener noreferrer nofollow">{t}</a>)}</p></div></section>
    {w.skills.length > 0 && <section className="grid @3xl:grid-cols-[1fr_2fr] gap-x-10 gap-y-4"><h2 className="italic text-[28px] leading-tight">Skills</h2><p className="text-[20px] leading-[1.6]">{w.skills.join(", ")}</p></section>}<L h="Experience" P={w.work} /><L h="Education" P={w.study} /></div>;
}
