import { answer } from "@/lib/answer";
import { Stop, connected, isAdmin, mentorOf, saveMentor } from "@/lib/deals";
import { connectable } from "@/lib/connect";
import { handleFor } from "@/lib/db";
import { gaps } from "@/lib/mentor";
import { fees } from "@/lib/pay";
import { body, me } from "@/lib/session";
export const GET = () => answer(async () => { const u = await me(); if (!u) throw new Stop("Sign in first", 401); const m = await mentorOf(u.uid), c = await connected(u.uid); return { mentor: m, connected: c, gaps: gaps(m, c), fees: fees(), connectable: connectable(), handle: await handleFor(u.uid, u.name), admin: isAdmin(u.uid) }; });
export const PUT = (req: Request) => answer(async () => { const u = await me(); if (!u) throw new Stop("Sign in first", 401); const b = await body(req, 500_000); if (!b) throw new Stop("Invalid request"); return saveMentor(u.uid, u.name, b); });
