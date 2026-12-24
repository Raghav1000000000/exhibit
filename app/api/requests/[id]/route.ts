import { answer } from "@/lib/answer";
import { Stop, act, chatOf, markSeen, mentorOf, mine, paid, view } from "@/lib/deals";
import { allow } from "@/lib/limit";
import { fees, goodSignature, settled } from "@/lib/pay";
import { body, me } from "@/lib/session";
type A = { params: Promise<{ id: string }> };
export const GET = (_: Request, { params }: A) => answer(async () => { const u = await me(); if (!u) throw new Stop("Sign in first", 401); const { id } = await params; const d = await mine(id, u.uid); const m = await mentorOf(d.mentor); const v = view(d, u.uid); if (v.unread) await markSeen(id, u.uid); return { deal: v, chat: await chatOf(id), mentor: { days: m.days, from: m.from, to: m.to, tz: m.tz, rate: m.rate, formats: m.formats }, fees: fees() }; });
export const POST = (req: Request, { params }: A) => answer(async () => {
  const u = await me(); if (!u) throw new Stop("Sign in first", 401); const { id } = await params; const b = await body(req); if (!b) throw new Stop("Invalid request"); if (!allow(`act:${u.uid}`, 60, 60_000)) throw new Stop("Slow down a little.", 429);
  if (b.action === "paid") { await mine(id, u.uid); const [o, p, s] = [b.order, b.payment, b.signature].map(String); if (!goodSignature(o, p, s)) throw new Stop("The payment could not be verified.", 403); const x = await settled(p); if (!x || x.order !== o) throw new Stop("The payment has not cleared yet. It will show here when it does.", 409); await paid(x, id); await markSeen(id, u.uid); return { ok: true }; }
  const r = await act(id, u.uid, b); await markSeen(id, u.uid); return r ?? { ok: true };
});
