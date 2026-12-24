import { answer } from "@/lib/answer";
import { Stop, paid } from "@/lib/deals";
import { goodHook, settled } from "@/lib/pay";
/* Razorpay calls this when a payment clears, even if the buyer closed the tab. */
export const POST = (req: Request) => answer(async () => {
  const raw = await req.text(); if (raw.length > 200_000 || !goodHook(raw, req.headers.get("x-razorpay-signature") ?? "")) throw new Stop("Bad signature", 401);
  const e = JSON.parse(raw).payload?.payment?.entity; if (!e?.id || !e.notes) return { ok: true }; const p = await settled(e.id); const deal = e.notes.deal; if (!p || typeof deal !== "string") return { ok: true };
  try { await paid(p, deal); } catch (x) { if (!(x instanceof Stop)) throw x; } return { ok: true };
});
