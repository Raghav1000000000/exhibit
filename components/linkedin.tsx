"use client";
import { useState } from "react";
import { publicOutcome, type Project } from "@/lib/data";
import { draftKey, useStore, type Draft } from "@/lib/store";
import { Btn, Dialog } from "./ui";
import { claimsIn } from "./doc";

const MAX = 3000;
const tag = (s: string) => "#" + s.replace(/\s\d+$/, "").replace(/[^A-Za-z0-9]/g, "");
function compose(p: Project, drafts: Record<string, Draft>) {
  const c = drafts[draftKey(p.id, "case")]?.text, r = drafts[draftKey(p.id, "resume")]?.text;
  const g = (k: "summary" | "problem" | "outcome") => c?.[k] && c[k] !== p.text[k].plain ? c[k] : k === "outcome" ? publicOutcome(p) : p.text[k].plain;
  const bl = (r?.bullets ?? p.text.bullets.plain).split("\n").filter(Boolean).map((b) => `• ${b}`).join("\n");
  let t = [g("summary") || p.title, g("problem"), bl && `What I did:\n${bl}`, g("outcome"), p.stack.map(tag).slice(0, 4).join(" ")].filter(Boolean).join("\n\n");
  p.claims.forEach((x) => { if (x.status !== "verified" && x.softer) t = t.replaceAll(x.softer[0], x.softer[1]); });
  return t;
}
function Composer({ p, onClose }: { p: Project; onClose: () => void }) {
  const { drafts, toast, folio, handle } = useStore(); const live = folio.published.includes(p.id) && handle; const [t, setT] = useState(() => compose(p, drafts)); const [url, setUrl] = useState(() => (live && typeof location !== "undefined" && location.protocol === "https:" ? `${location.origin}/p/${handle}/${p.id}` : ""));
  const ok = !url.trim() || /^https?:\/\/[^\s]+\.[^\s]+$/.test(url.trim()); const full = url.trim() ? `${t.trim()}\n\n${url.trim()}` : t.trim();
  const len = [...full].length; const weak = claimsIn(t, p).filter((c) => c.status !== "verified");
  const copy = async () => { try { await navigator.clipboard.writeText(full); return true; } catch { return false; } };
  const open = async () => { window.open(`https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(full)}`, "_blank", "noopener,noreferrer"); toast((await copy()) ? "LinkedIn opened. The post is also on your clipboard." : "LinkedIn opened in a new tab"); onClose(); };
  return <div>
    <label htmlFor="li-t" className="block text-[14px] mb-1.5">Post by {folio.name}</label><textarea id="li-t" rows={13} className="field leading-[1.5]" value={t} onChange={(e) => setT(e.target.value)} />
    <div className="flex justify-between gap-4 text-[13px] mt-1.5"><button type="button" className="lnk" onClick={() => setT(compose(p, drafts))}>Restore generated text</button><span className={len > MAX ? "text-alert font-medium" : "text-mute"}>{len} of {MAX}</span></div>
    {weak.length > 0 && <p className="mt-3 text-[14px]"><span className="gap">{weak.map((w) => `“${w.phrases.find((x) => t.includes(x))}”`).join(", ")}</span> has no evidence yet. Change it or make sure you can back it up.</p>}
    <label className="block mt-4"><span className="block text-[14px] mb-1.5">Link <span className="text-mute">(optional)</span></span><input id="li-u" className="field" placeholder="https://" value={url} onChange={(e) => setUrl(e.target.value)} /></label>
    {!ok && <p role="alert" className="text-alert text-[14px] mt-1">Enter a public address starting with https://</p>}
    <p className="text-[13px] text-mute mt-4">LinkedIn opens with this text filled in. Nothing is posted until you press Post there.</p>
    <div className="flex flex-wrap justify-end gap-2 mt-4"><Btn small onClick={async () => toast((await copy()) ? "Post copied" : "Copying was blocked by the browser")}>Copy</Btn><Btn small kind="primary" disabled={!t.trim() || !ok || len > MAX} onClick={open}>Open in LinkedIn</Btn></div></div>;
}
export function LinkedInButton({ p }: { p: Project }) {
  const [o, set] = useState(false);
  return <><Btn small onClick={() => set(true)}>Post on LinkedIn</Btn><Dialog open={o} onClose={() => set(false)} title={`Post about ${p.short}`}><Composer p={p} onClose={() => set(false)} /></Dialog></>;
}
