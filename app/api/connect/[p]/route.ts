import { randomBytes } from "crypto";
import { NextResponse } from "next/server";
import { back, base, isWho, provider } from "@/lib/connect";
import { updateDoc } from "@/lib/db";
import type { Connected } from "@/lib/mentor";
import { myId } from "@/lib/session";
type A = { params: Promise<{ p: string }> };
export async function GET(_: Request, { params }: A) {
  const { p } = await params; if (!(await myId())) return NextResponse.redirect(`${base()}/signin?callbackUrl=${encodeURIComponent("/app/mentor?tab=profile")}`); const c = isWho(p) && provider(p); if (!c) return NextResponse.redirect(`${base()}/app/mentor?tab=profile&connect=off`);
  const state = randomBytes(24).toString("hex"); const u = new URL(c.auth); u.search = new URLSearchParams({ response_type: "code", client_id: c.id, redirect_uri: back(p as "github"), state, ...(c.scope && { scope: c.scope }) }).toString();
  const r = NextResponse.redirect(u); r.cookies.set(`connect-${p}`, state, { httpOnly: true, sameSite: "lax", secure: base().startsWith("https"), maxAge: 600, path: "/api/connect" }); return r;
}
export async function DELETE(_: Request, { params }: A) { const { p } = await params; const uid = await myId(); if (!uid || !isWho(p)) return NextResponse.json({ error: "Sign in first" }, { status: 401 }); await updateDoc<Connected>(`connect:${uid}`, (o) => { const n = { ...o }; delete n[p]; return n; }); return NextResponse.json({ ok: true }); }
