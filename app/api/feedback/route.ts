import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { getDoc, updateDoc } from "@/lib/db";
import { allow, ip } from "@/lib/limit";
import { ABOUT, type Inbox, type Note } from "@/lib/profile";
import { publicSite } from "@/lib/public";
import { body, myId } from "@/lib/session";
const no = (error: string, status = 400) => NextResponse.json({ error }, { status });
const ok = () => NextResponse.json({ ok: true });
export async function GET() { const uid = await myId(); if (!uid) return no("Sign in first", 401); const r: Inbox = { notes: (await getDoc<Note[]>(`notes:${uid}`)) ?? [], views: (await getDoc<Inbox["views"]>(`views:${uid}`)) ?? {} }; return NextResponse.json(r, { headers: { "Cache-Control": "no-store" } }); }
/* Anyone reading a published page can leave a note. Only its owner can read it. */
export async function POST(req: Request) {
  const b = await body(req); if (!b || typeof b.handle !== "string" || typeof b.id !== "string" || typeof b.text !== "string") return no("Invalid request");
  const text = b.text.trim(); if (text.length < 3) return no("Write a few words first."); if (text.length > 1000) return no("Keep it under 1,000 characters.");
  if (b.website) return ok(); // filled only by bots
  const s = await publicSite(b.handle); const p = s?.projects.find((x) => x.id === b.id); if (!s || !p) return no("That page is no longer published.", 404);
  if (!s.profile.notes) return no("Notes are turned off for this page.", 403);
  if (!allow(`note:${ip(req)}`, 5) || !allow(`notes-to:${s.uid}`, 60)) return no("Too many notes for now. Try again later.", 429);
  const n: Note = { id: randomUUID(), at: new Date().toISOString(), project: p.id, title: p.title, about: (ABOUT as readonly string[]).includes(b.about as string) ? (b.about as string) : ABOUT[0], text, from: typeof b.from === "string" ? b.from.trim().slice(0, 80) : "", read: false, done: false };
  await updateDoc<Note[]>(`notes:${s.uid}`, (o) => [n, ...(o ?? [])].slice(0, 500)); return NextResponse.json({ ok: true }, { status: 201 });
}
export async function PATCH(req: Request) {
  const uid = await myId(); if (!uid) return no("Sign in first", 401); const b = await body(req); if (!b || typeof b.id !== "string") return no("Invalid request");
  await updateDoc<Note[]>(`notes:${uid}`, (o) => (o ?? []).map((n) => (n.id === b.id ? { ...n, ...(typeof b.read === "boolean" && { read: b.read }), ...(typeof b.done === "boolean" && { done: b.done }) } : n))); return ok();
}
export async function DELETE(req: Request) {
  const uid = await myId(); if (!uid) return no("Sign in first", 401); const b = await body(req); if (!b || typeof b.id !== "string") return no("Invalid request");
  await updateDoc<Note[]>(`notes:${uid}`, (o) => (o ?? []).filter((n) => n.id !== b.id)); return ok();
}
