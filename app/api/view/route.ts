import { NextResponse } from "next/server";
import { updateDoc } from "@/lib/db";
import { allow, ip } from "@/lib/limit";
import type { Inbox } from "@/lib/profile";
import { publicSite } from "@/lib/public";
import { body, myId } from "@/lib/session";
/* Counts opens per page per day. Nothing about the visitor is stored, and the owner is not counted. */
export async function POST(req: Request) {
  const done = new NextResponse(null, { status: 204 }); const b = await body(req); if (!b || typeof b.handle !== "string" || typeof b.id !== "string") return done;
  if (!allow(`view:${ip(req)}`, 120) || !allow(`view:${ip(req)}:${b.handle}:${b.id}`, 1, 1800_000)) return done;
  const s = await publicSite(b.handle); if (!s || s.uid === (await myId())) return done; if (b.id ? !s.projects.some((p) => p.id === b.id) : !s.folio.site) return done;
  const k = (b.id as string) || "*", d = new Date().toISOString().slice(0, 10);
  await updateDoc<Inbox["views"]>(`views:${s.uid}`, (o) => { const days = { ...o?.[k], [d]: (o?.[k]?.[d] ?? 0) + 1 }; return { ...o, [k]: Object.fromEntries(Object.entries(days).sort().slice(-365)) }; }); return done;
}
