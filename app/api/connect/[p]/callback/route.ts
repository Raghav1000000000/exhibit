import { NextResponse, type NextRequest } from "next/server";
import { back, base, isWho, provider } from "@/lib/connect";
import { updateDoc } from "@/lib/db";
import type { Connected } from "@/lib/mentor";
import { myId } from "@/lib/session";
export async function GET(req: NextRequest, { params }: { params: Promise<{ p: string }> }) {
  const { p } = await params; const end = (x: string) => { const r = NextResponse.redirect(`${base()}/app/mentor?tab=profile&connect=${x}`); r.cookies.set(`connect-${p}`, "", { path: "/api/connect", maxAge: 0 }); return r; };
  const uid = await myId(), c = isWho(p) ? provider(p) : null, q = req.nextUrl.searchParams, st = req.cookies.get(`connect-${p}`)?.value; if (!uid || !c || !st || q.get("state") !== st || !q.get("code")) return end("failed");
  try {
    const t = await (await fetch(c.token, { method: "POST", headers: { Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "authorization_code", code: q.get("code")!, redirect_uri: back(p as "github"), client_id: c.id, client_secret: c.secret }), signal: AbortSignal.timeout(15_000) })).json(); if (!t.access_token) return end("failed");
    const u = await (await fetch(c.me, { headers: { Authorization: `Bearer ${t.access_token}`, Accept: "application/json", "User-Agent": "exhibit" }, signal: AbortSignal.timeout(15_000) })).json();
    if (p === "github" && /^[\w-]{1,60}$/.test(u.login ?? "")) await updateDoc<Connected>(`connect:${uid}`, (o) => ({ ...o, github: { login: u.login, url: `https://github.com/${u.login}` } })); else if (p === "linkedin" && typeof u.name === "string") await updateDoc<Connected>(`connect:${uid}`, (o) => ({ ...o, linkedin: { name: u.name.slice(0, 80) } })); else return end("failed");
    return end("done");
  } catch { return end("failed"); }
}
