import "server-only";
import { getServerSession } from "next-auth";
import { authOptions } from "./auth";
import { getDoc } from "./db";
/* A disabled account is treated as signed out everywhere, even with a session still in its browser. */
export const isOff = async (uid: string) => Boolean(await getDoc<boolean>(`disabled:${uid}`));
export async function me() { const u = (await getServerSession(authOptions))?.user as { uid?: string; name?: string } | undefined; return u?.uid && !(await isOff(u.uid)) ? { uid: u.uid, name: u.name ?? "" } : null; }
export const myId = async () => (await me())?.uid ?? null;
export async function body(req: Request, max = 10_000): Promise<Record<string, unknown> | null> {
  if (!req.headers.get("content-type")?.includes("application/json")) return null; const raw = await req.text(); if (raw.length > max) return null;
  try { const v = JSON.parse(raw); return v && typeof v === "object" && !Array.isArray(v) ? v : null; } catch { return null; }
}
