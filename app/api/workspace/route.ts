import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/deals";
import { me } from "@/lib/session";
import { getDoc, handleFor, setDoc } from "@/lib/db";
const no = (error: string, status: number) => NextResponse.json({ error }, { status });
export async function GET() { const u = await me(); if (!u) return no("Sign in first", 401); return NextResponse.json({ state: await getDoc(`ws:${u.uid}`), handle: await handleFor(u.uid, u.name), admin: isAdmin(u.uid), mentor: !!(await getDoc<{ since?: string }>(`mentor:${u.uid}`))?.since }, { headers: { "Cache-Control": "no-store" } }); }
export async function PUT(req: Request) {
  const u = await me(); if (!u) return no("Sign in first", 401);
  if (!req.headers.get("content-type")?.includes("application/json")) return no("Invalid request", 400);
  if (Number(req.headers.get("content-length") ?? 0) > 12_000_000) return no("Too large", 413);
  const raw = await req.text(); if (raw.length > 12_000_000) return no("Your work is over the 12 MB limit. Remove some screenshots.", 413);
  let s; try { s = JSON.parse(raw); } catch { return no("Invalid request", 400); }
  if (!s || !Array.isArray(s.projects) || s.projects.length > 100 || typeof s.drafts !== "object" || !s.drafts || !Array.isArray(s.folio?.published) || !Array.isArray(s.folio?.order) || !Array.isArray(s.folio?.hidden) || (s.log !== undefined && (!Array.isArray(s.log) || s.log.length > 300)) || (s.jobs !== undefined && (!Array.isArray(s.jobs) || s.jobs.length > 30)) || (s.profile !== undefined && (typeof s.profile !== "object" || !s.profile))) return no("Invalid request", 400);
  await setDoc(`ws:${u.uid}`, s); return NextResponse.json({ ok: true });
}
