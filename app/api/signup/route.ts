import { NextResponse } from "next/server";
import { createUser } from "@/lib/users";
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
export async function POST(req: Request) {
  if (!req.headers.get("content-type")?.includes("application/json")) return bad("Invalid request");
  let b: Record<string, unknown>; try { b = await req.json(); } catch { return bad("Invalid request"); }
  if (!b || typeof b.email !== "string" || typeof b.password !== "string" || typeof b.name !== "string") return bad("Invalid request");
  if (!b.name.trim() || b.name.length > 80) return bad("Enter your name, up to 80 characters.");
  if (b.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email.trim())) return bad("Enter a full email address.");
  if (b.password.length < 10 || b.password.length > 200) return bad("Use a password of 10 to 200 characters.");
  const u = await createUser(b.email, b.name, b.password);
  return u ? NextResponse.json({ ok: true }, { status: 201 }) : bad("An account with this email already exists. Sign in instead.", 409);
}
