import { NextResponse } from "next/server";
import { myId } from "@/lib/session";
import { fetchPage } from "@/lib/safefetch";
const seen = new Map<string, number[]>();
export async function POST(req: Request) {
  const uid = await myId(); if (!uid) return NextResponse.json({ error: "Sign in first" }, { status: 401 });
  if (!req.headers.get("content-type")?.includes("application/json")) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const now = Date.now(), L = (seen.get(uid) ?? []).filter((t) => now - t < 3600_000); if (L.length >= 30) return NextResponse.json({ error: "Too many pages read this hour. Try again later." }, { status: 429 }); seen.set(uid, [...L, now]);
  const b = await req.json().catch(() => null); if (typeof b?.url !== "string" || b.url.length > 2000) return NextResponse.json({ error: "Enter a full web address." }, { status: 400 });
  try { return NextResponse.json(await fetchPage(/^https?:\/\//i.test(b.url) ? b.url : `https://${b.url}`)); } catch (e) { return NextResponse.json({ error: (e as Error).message }, { status: 422 }); }
}
