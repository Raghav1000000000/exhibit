"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { getSession, signIn, signOut, useSession } from "next-auth/react";
import { useState } from "react";
import { GitBranch } from "lucide-react";
import { motion } from "framer-motion";
import { Scene } from "./auth-scene";
import { Btn, EASE, Logo } from "./ui";

/* Only same-site paths are followed after sign-in. */
const safe = (v: string | null) => { if (!v) return "/app"; try { const u = new URL(v, location.origin); return u.origin === location.origin ? u.pathname + u.search : "/app"; } catch { return "/app"; } };
const ERR: Record<string, string> = { OAuthSignin: "GitHub sign-in could not start. Check the GitHub keys and try again.", OAuthCallback: "GitHub did not complete the sign-in. Try again.", AccessDenied: "GitHub access was declined.", Callback: "GitHub did not complete the sign-in. Try again." };

export function AuthForm({ mode, github }: { mode: "in" | "up"; github: boolean }) {
  const sp = useSearchParams(); const up = mode === "up"; const q = sp.get("callbackUrl"); const qs = q ? `?callbackUrl=${encodeURIComponent(q)}` : "";
  const [name, setName] = useState(""); const [email, setEmail] = useState(""); const [pw, setPw] = useState(""); const [show, setShow] = useState(false); const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(sp.get("error") ? ERR[sp.get("error")!] ?? "Sign-in did not work. Try again." : "");
  const repo = (() => { try { const m = new URL(q ?? "", "http://x").searchParams.get("ref")?.match(/([\w.-]+)\/?$/); return m ? m[1].replace(/\.git$/, "").replace(/[-_]/g, " ") : ""; } catch { return ""; } })();
  const toDesk = q?.includes("/app/mentor"), toMentor = q?.includes("/mentors/"); const mailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()); const steps = up ? [!!name.trim(), mailOk, pw.length >= 10] : [mailOk, pw.length > 0]; const done = steps.filter(Boolean).length; const who = up ? name.trim() : email.split("@")[0];
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); if (busy) return;
    if (up && !name.trim()) return setErr("Enter your name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setErr("Enter a full email address.");
    if (up ? pw.length < 10 : !pw) return setErr(up ? "Use a password of at least 10 characters." : "Enter your password.");
    setBusy(true); setErr("");
    try {
      if (up) { const r = await fetch("/api/signup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, email, password: pw }) }); if (!r.ok) { setErr((await r.json().catch(() => ({}))).error ?? "The account could not be created. Try again."); return setBusy(false); } }
      const r = await signIn("credentials", { email, password: pw, redirect: false });
      if (r?.ok && !r.error && (await getSession())) { location.assign(safe(q)); return; }
      setErr(r?.error === "TooMany" ? "Too many attempts. Wait 15 minutes and try again." : "That email and password do not match.");
    } catch { setErr("The server could not be reached. Try again."); }
    setBusy(false);
  };
  const tab = (t: string, h: string, on: boolean) => <Link href={h + qs} aria-current={on ? "page" : undefined} className={"relative pb-3 head text-[20px] " + (on ? "" : "text-mute hover:text-ink")}>{t}{on && <motion.span layoutId="auth-tab" className="absolute inset-x-0 bottom-0 h-[4px] bg-mark" transition={{ duration: 0.4, ease: EASE }} />}</Link>;
  return <div className="min-h-dvh grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
    <div className="px-5 md:px-14 py-7 flex flex-col"><Link href="/" aria-label="Exhibit home" className="self-start"><Logo /></Link>
      <main className="m-auto w-full max-w-[440px] py-8 lg:py-10"><h1 className="display text-[clamp(46px,5.2vw,76px)]">{repo ? `Let's frame ${repo}.` : up && toDesk ? "Share what you know." : up && toMentor ? "One step before your pitch." : up ? "Put your work on the wall." : "Welcome back."}</h1><p className="mt-4 text-[16px] text-graphite">{up && toDesk ? "Create an account, then fill in your mentor profile. It is listed only when you choose." : up && toMentor ? "Your pitch is kept in this tab. Create an account to send it and talk to the mentor." : up ? "Exhibit reads your project and drafts the case study, report, slides and README. You edit and publish." : "Your projects and pages are where you left them."}</p>
        <nav aria-label="Account" className="flex gap-7 mt-8 border-b border-rule">{tab("Sign in", "/signin", !up)}{tab("Create account", "/signup", up)}</nav>
        {github && <><Btn kind="dark" className="w-full mt-7" disabled={busy} onClick={() => signIn("github", { callbackUrl: safe(q) })}><GitBranch size={18} />Continue with GitHub</Btn>
        
        <div className="flex items-center gap-4 my-7 text-[13px] text-mute"><span className="h-px bg-rule flex-1" />or use email<span className="h-px bg-rule flex-1" /></div></>}
        <form onSubmit={submit} noValidate className={github ? "space-y-4" : "space-y-4 mt-7"}>
          {up && <label className="block"><span className="block text-[14px] mb-1.5">Name</span><input id="a-name" className="field" autoComplete="name" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} /></label>}
          <label className="block"><span className="block text-[14px] mb-1.5">Email</span><input id="a-email" type="email" className="field" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          <div><div className="flex justify-between mb-1.5"><label htmlFor="a-pw" className="text-[14px]">Password</label><button type="button" className="lnk text-[13px]" aria-pressed={show} onClick={() => setShow(!show)}>{show ? "Hide" : "Show"}</button></div><input id="a-pw" type={show ? "text" : "password"} className="field" autoComplete={up ? "new-password" : "current-password"} maxLength={200} aria-describedby={up ? "a-hint" : undefined} value={pw} onChange={(e) => setPw(e.target.value)} />{up && <p id="a-hint" className="mt-1.5 text-[13px] text-mute"><span className="flex gap-1 mb-1.5" aria-hidden>{Array.from({ length: 10 }, (_, i) => <span key={i} className={"h-1.5 flex-1 border border-ink transition-colors " + (i < pw.length ? "bg-mark" : "")} />)}</span>At least 10 characters.</p>}</div>
          {err && <p role="alert" className="text-alert font-medium">{err}</p>}
          <Btn type="submit" kind="primary" className="w-full h-14!" disabled={busy}>{busy ? "One moment" : up ? "Create account" : "Sign in"}</Btn>
        </form></main></div>
    <div className="dark-room flex bg-room text-sheet items-center justify-center p-8 lg:p-12 overflow-hidden lg:sticky lg:top-0 lg:h-dvh"><Scene name={who} repo={repo} done={done} total={steps.length} /></div>
  </div>;
}
export function Account({ compact }: { compact?: boolean }) {
  const { data, status } = useSession(); if (status === "loading") return null;
  const out = () => signOut({ callbackUrl: "/" });
  if (!data?.user) return null;
  const via = (data.user as { via?: string }).via;
  return compact ? <button type="button" className="lnk text-[13px]" onClick={out}>Sign out</button> : <div className="flex flex-wrap items-center justify-between gap-4"><div className="min-w-0"><p className="font-medium">{data.user.name}</p><p className="text-[14px] text-mute break-all">{data.user.email ?? "No public email"}, signed in with {via === "github" ? "GitHub" : "email"}</p></div><Btn small onClick={out}>Sign out</Btn></div>;
}
