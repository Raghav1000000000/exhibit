import "server-only";
import { createHmac, timingSafeEqual } from "crypto";
import type { Fees } from "./mentor";
/* Razorpay over plain HTTPS. With no keys, only free sessions can be booked. */
const ID = process.env.RAZORPAY_KEY_ID ?? "", SECRET = process.env.RAZORPAY_KEY_SECRET ?? "", HOOK = process.env.RAZORPAY_WEBHOOK_SECRET ?? "", API = process.env.RAZORPAY_API ?? "https://api.razorpay.com/v1";
const pct = (v: string | undefined, d: number) => { const n = Number(v ?? d); return Number.isFinite(n) && n >= 0 && n <= 50 ? n : d; };
export const fees = (): Fees => ({ learner: pct(process.env.FEE_LEARNER_PERCENT, 5), mentor: pct(process.env.FEE_MENTOR_PERCENT, 10), currency: process.env.PAY_CURRENCY ?? "INR", ready: Boolean(ID && SECRET), key: ID || undefined });
async function call(path: string, body?: object, idem?: string) {
  const r = await fetch(API + path, { method: body ? "POST" : "GET", headers: { Authorization: `Basic ${Buffer.from(`${ID}:${SECRET}`).toString("base64")}`, "Content-Type": "application/json", ...(idem && { "X-Refund-Idempotency": idem }) }, body: body && JSON.stringify(body), cache: "no-store", signal: AbortSignal.timeout(15_000) });
  if (!r.ok) throw new Error(`The payment service returned ${r.status}`); return r.json();
}
const same = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };
const sign = (s: string, k: string) => createHmac("sha256", k).update(s).digest("hex");
export const newOrder = (amount: number, currency: string, deal: string): Promise<{ id: string; amount: number }> => call("/orders", { amount, currency, receipt: deal.slice(0, 40), notes: { deal } });
export const goodSignature = (order: string, payment: string, sig: string) => Boolean(SECRET) && same(sign(`${order}|${payment}`, SECRET), sig);
export const goodHook = (raw: string, sig: string) => Boolean(HOOK) && same(sign(raw, HOOK), sig);
/* Asks the provider, never the browser, what was paid. */
export async function settled(payment: string): Promise<{ id: string; order: string; amount: number; currency: string } | null> {
  if (!/^pay_\w+$/.test(payment)) return null; let p = await call(`/payments/${payment}`); if (p.status === "authorized") p = await call(`/payments/${payment}/capture`, { amount: p.amount, currency: p.currency });
  return p.status === "captured" ? { id: p.id, order: p.order_id, amount: p.amount, currency: p.currency } : null;
}
export const refund = (payment: string, amount: number) => call(`/payments/${payment}/refund`, { amount }, `refund-${payment}`.slice(0, 40));
