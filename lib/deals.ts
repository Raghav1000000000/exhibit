import "server-only";
import { randomUUID } from "crypto";
import { getDoc, handleFor, setDoc, updateDoc } from "./db";
import { HOLD_MS, LENGTHS, OPEN, cash, cleanMentor, endOf, gaps, moneyOf, priceOf, blankMentor, type Connected, type Deal, type Format, type Mentor, type Message, type Offer, type PublicMentor, type Review, type View } from "./mentor";
import { fees, newOrder, refund } from "./pay";
import { publicSite } from "./public";

export class Stop extends Error { constructor(m: string, public status = 400) { super(m); } }
export const mentorOf = async (uid: string) => ({ ...blankMentor(), ...(await getDoc<Mentor>(`mentor:${uid}`)) });
export const connected = async (uid: string) => (await getDoc<Connected>(`connect:${uid}`)) ?? {};
export async function saveMentor(uid: string, name: string, v: Record<string, unknown>) {
  const old = await mentorOf(uid), c = await connected(uid);
  /* For now mentors are added by an admin (lib/admin.ts makeMentor); people cannot list themselves. */
  if (!old.since) throw new Stop("Mentors are added by the Exhibit team for now.", 403);
  const m = cleanMentor(v, old); if (!m.since) m.since = new Date().toISOString(); const g = gaps(m, c); const asked = m.live; if (g.length) m.live = false; if (await getDoc<boolean>(`mentor-hidden:${uid}`)) m.live = false;
  await handleFor(uid, name || m.name); await setDoc(`mentor:${uid}`, m); await updateDoc<string[]>("mentors", (o) => (o?.includes(uid) ? o : [...(o ?? []), uid])); return { mentor: m, gaps: g, blocked: asked && !m.live };
}
async function card(uid: string): Promise<PublicMentor | null> {
  const m = await mentorOf(uid); if (!m.live || (await getDoc(`disabled:${uid}`))) return null; const handle = await handleFor(uid, m.name); const site = await publicSite(handle); const reviews = (await getDoc<Review[]>(`reviews:${uid}`)) ?? []; const sessions = (await getDoc<string[]>(`finished:${uid}`))?.length ?? 0;
  const { meet, live, ...pub } = m; void meet; void live;
  return { ...pub, handle, connected: await connected(uid), reviews: reviews.slice(0, 20).map((r) => ({ ...r, req: "" })), stars: reviews.length ? reviews.reduce((n, r) => n + r.stars, 0) / reviews.length : 0, sessions, folio: Boolean(site?.folio.site), projects: site?.folio.site ? site.projects.filter((p) => !site.folio.hidden.includes(p.id)).slice(0, 6).map((p) => ({ id: p.id, title: p.title, blurb: p.blurb, tint: p.tint })) : [] };
}
export async function directory() { const all = await Promise.all(((await getDoc<string[]>("mentors")) ?? []).map((u) => card(u).catch(() => null))); return all.filter((x): x is PublicMentor => !!x).sort((a, b) => b.sessions - a.sessions || b.reviews.length - a.reviews.length || a.name.localeCompare(b.name)); }
export async function mentorByHandle(h: string) { if (!/^[a-z0-9-]{1,60}$/.test(h)) return null; const uid = await getDoc<string>(`handle:${h}`); if (!uid) return null; const c = await card(uid); return c && { uid, card: c }; }

const get = (id: string) => (/^[a-f0-9-]{36}$/.test(id) ? getDoc<Deal>(`deal:${id}`) : Promise.resolve(null));
export async function mine(id: string, uid: string) { const d = await get(id); if (!d || (d.mentor !== uid && d.learner !== uid)) throw new Stop("That request was not found.", 404); return d; }
const change = (id: string, fn: (d: Deal) => void) => updateDoc<Deal>(`deal:${id}`, (o) => { if (!o) throw new Stop("That request was not found.", 404); const d = structuredClone(o); fn(d); d.last = new Date().toISOString(); return d; });
const role = (d: Deal, uid: string) => (d.mentor === uid ? "mentor" : "learner") as "mentor" | "learner";
export function view(d: Deal, uid: string): View { const { mentor, learner, orders, seen, ...v } = d; void mentor; void learner; void orders; const r = role(d, uid); return { ...v, meet: r === "mentor" || d.status === "booked" || d.status === "done" ? d.meet : "", role: r, unread: !seen[uid] || seen[uid] < d.last, money: moneyOf(d) }; }
export async function dealsOf(uid: string) { const ids = (await getDoc<string[]>(`deals-of:${uid}`)) ?? []; return (await Promise.all(ids.map(get))).filter((d): d is Deal => !!d).sort((a, b) => b.last.localeCompare(a.last)); }
export const chatOf = async (id: string) => (await getDoc<Message[]>(`chat:${id}`)) ?? [];
const say = (id: string, by: Message["by"], text: string) => updateDoc<Message[]>(`chat:${id}`, (o) => [...(o ?? []), { id: randomUUID(), at: new Date().toISOString(), by, text }].slice(-1500));
export const markSeen = (id: string, uid: string) => updateDoc<Deal>(`deal:${id}`, (o) => { if (!o) throw new Stop("That request was not found.", 404); return { ...o, seen: { ...o.seen, [uid]: new Date().toISOString() } }; });
const str = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const future = (v: unknown) => { const t = typeof v === "string" ? new Date(v).getTime() : NaN; return Number.isFinite(t) && t > Date.now() + 10 * 60_000 && t < Date.now() + 120 * 864e5 ? new Date(t).toISOString() : ""; };

export async function pitch(uid: string, name: string, b: Record<string, unknown>) {
  const m = await mentorByHandle(str(b.handle, 60)); if (!m) throw new Stop("That mentor is not taking requests.", 404); if (m.uid === uid) throw new Stop("You cannot send a pitch to yourself.");
  const topic = str(b.topic, 120), text = str(b.pitch, 2000); if (topic.length < 5) throw new Stop("Say what you want help with."); if (text.length < 40) throw new Stop("Write at least 40 characters, so the mentor can decide.");
  const minutes = Number(b.minutes); if (!LENGTHS.includes(minutes)) throw new Stop("Choose a length."); const format = b.format as Format; if (!m.card.formats.includes(format)) throw new Stop("This mentor does not offer that format.");
  const times = (Array.isArray(b.times) ? b.times : []).slice(0, 3).map(future).filter(Boolean); if (!times.length) throw new Stop("Suggest at least one time in the next four months.");
  const open = (await dealsOf(uid)).filter((d) => d.learner === uid && OPEN.includes(d.status)); if (open.some((d) => d.mentor === m.uid)) throw new Stop("You already have an open request with this mentor.", 409); if (open.length >= 10) throw new Stop("You have 10 open requests. Close one first.", 409);
  let project: Deal["project"] = null; if (typeof b.project === "string" && b.project) { const h = await handleFor(uid, name); const p = (await publicSite(h))?.projects.find((x) => x.id === b.project); if (p) project = { title: p.title, url: `/p/${h}/${p.id}` }; }
  const now = new Date().toISOString(); const d: Deal = { id: randomUUID(), mentor: m.uid, learner: uid, mentorName: m.card.name, learnerName: name || "A learner", mentorHandle: m.card.handle, topic, pitch: text, project, times, minutes, format, at: now, last: now, status: "sent", offer: null, price: null, payBy: "", orders: [], payment: null, refund: [], paidOut: "", meet: (await mentorOf(m.uid)).meet, doneAt: "", confirmedAt: "", problem: null, review: null, seen: { [uid]: now } };
  /* One open request per pair, decided inside a single write. */
  await updateDoc<Record<string, string>>(`pair:${uid}`, (o) => { if (o?.[m.uid]) throw new Stop("You already have an open request with this mentor.", 409); return { ...o, [m.uid]: d.id }; });
  await setDoc(`deal:${d.id}`, d); for (const u of [uid, m.uid]) await updateDoc<string[]>(`deals-of:${u}`, (o) => [d.id, ...(o ?? [])]); await updateDoc<string[]>("deals", (o) => [d.id, ...(o ?? [])]);
  return d;
}
const unpair = (d: Deal) => updateDoc<Record<string, string>>(`pair:${d.learner}`, (o) => { const n = { ...o }; if (n[d.mentor] === d.id) delete n[d.mentor]; return n; });
/* A mentor's calendar. Unpaid holds lapse at `until`; booked ones do not. */
type Slots = Record<string, { a: number; b: number; until: number }>;
const reserve = (d: Deal, until: number) => updateDoc<Slots>(`slots:${d.mentor}`, (o) => { const a = new Date(d.offer!.start).getTime(), b = endOf(d.offer!), now = Date.now(); const n: Slots = {}; for (const [k, v] of Object.entries(o ?? {})) if (k !== d.id && v.b > now - 864e5 && (!v.until || v.until > now)) { if (v.a < b && a < v.b) throw new Stop("The mentor already has a session at that time.", 409); n[k] = v; } n[d.id] = { a, b, until }; return n; });
const release = (d: Deal) => updateDoc<Slots>(`slots:${d.mentor}`, (o) => { const n = { ...o }; delete n[d.id]; return n; });
async function giveBack(d: Deal, payment: string, amount: number) {
  let todo = false; await change(d.id, (x) => { todo = !x.refund.some((r) => r.payment === payment && r.state === "done"); if (!x.refund.some((r) => r.payment === payment)) x.refund.push({ state: "pending", amount, payment, at: new Date().toISOString() }); }); if (!todo) return;
  try { await refund(payment, amount); await change(d.id, (x) => { x.refund.forEach((r) => { if (r.payment === payment) r.state = "done"; }); }); } catch { /* stays pending for the admin to retry */ }
}
export const retryRefunds = async (id: string) => { const d = await get(id); for (const r of d?.refund ?? []) if (r.state === "pending") await giveBack(d!, r.payment, r.amount); };
async function book(id: string) {
  let first = false; const d = await change(id, (x) => { if (x.status === "booked") return; if (x.status !== "agreed") throw new Stop("That request can no longer be booked.", 409); x.status = "booked"; first = true; }); if (first) await say(id, "system", `Session booked for ${utc(d.offer!.start)}.`); return d;
}
const utc = (iso: string) => `[[${iso}]]`; // shown in each reader's own time zone
/* Called by the browser and by the webhook. Safe to run any number of times for one payment. */
export async function paid(p: { id: string; order: string; amount: number; currency: string }, dealId: string) {
  const d = await get(dealId); const ord = d?.orders.find((o) => o.id === p.order); if (!d || !ord) throw new Stop("That payment does not match a request.", 404); if (d.payment?.id === p.id) return d;
  let ok = false; try { if (d.status === "agreed" && d.price && p.amount === d.price.total && p.currency === d.price.currency && new Date(d.offer!.start).getTime() > Date.now()) { await reserve(d, 0); ok = true; } } catch { /* the time was taken while the payment was open */ }
  let won = false, fresh = false; const n = await change(dealId, (x) => { if (x.payment?.id === p.id) { won = true; return; } if (ok && !x.payment && x.status === "agreed" && x.offer!.start === d.offer!.start && x.price!.total === p.amount) { x.payment = { id: p.id, order: p.order, amount: p.amount, at: new Date().toISOString() }; x.status = "booked"; won = fresh = true; } });
  if (!won) { if (ok && n.status !== "booked") await release(n); await giveBack(n, p.id, p.amount); await say(dealId, "system", "A payment arrived after the plan had changed, so it is being refunded."); throw new Stop("The plan changed before the payment arrived. It is being refunded.", 409); }
  if (fresh) await say(dealId, "system", `Paid. Session booked for ${utc(n.offer!.start)}.`); return n;
}

export async function act(id: string, uid: string, b: Record<string, unknown>) {
  const d0 = await mine(id, uid), me = role(d0, uid), need = (who: "mentor" | "learner") => { if (me !== who) throw new Stop(`Only the ${who} can do that.`, 403); }; const at = (x: Deal, ...s: Deal["status"][]) => { if (!s.includes(x.status)) throw new Stop("This request has moved on. Reload to see where it is.", 409); };
  const log = (t: string) => say(id, "system", t), name = me === "mentor" ? d0.mentorName : d0.learnerName, f = fees();
  switch (b.action) {
    case "message": {
      const t = str(b.text, 2000); if (!t) throw new Stop("Write a message first."); const chat = await chatOf(id), sent = chat.filter((m) => m.by === me).length;
      if (["declined", "withdrawn", "cancelled"].includes(d0.status)) throw new Stop("This chat is closed."); if (d0.status === "done" && Date.now() > new Date(d0.doneAt).getTime() + 7 * 864e5) throw new Stop("This chat closed a week after the session.");
      if (me === "learner" && d0.status === "sent" && sent >= 3 && !chat.some((m) => m.by === "mentor")) throw new Stop("Wait for the mentor to reply before sending more.", 429); if (OPEN.slice(0, 3).includes(d0.status) && sent >= 60) throw new Stop("Agree a session to keep talking.", 429);
      await say(id, me, t); await change(id, () => {}); break; }
    case "accept": need("mentor"); await change(id, (x) => { at(x, "sent"); x.status = "talking"; }); await log(`${name} accepted the pitch. Agree a time and price below.`); break;
    case "decline": { need("mentor"); const d = await change(id, (x) => { at(x, "sent", "talking"); x.status = "declined"; }); await unpair(d); await log(`${name} declined. The chat is closed.`); break; }
    case "withdraw": { need("learner"); const d = await change(id, (x) => { at(x, "sent", "talking", "agreed"); x.status = "withdrawn"; }); await release(d); await unpair(d); await log(`${name} withdrew the request.`); break; }
    case "offer": {
      const start = future(b.start), minutes = Number(b.minutes), rate = Math.round(Number(b.rate)), format = b.format as Format; if (!start) throw new Stop("Choose a time at least 10 minutes from now."); if (!LENGTHS.includes(minutes)) throw new Stop("Choose a length."); if (!(rate >= 0 && rate <= 1_000_000)) throw new Stop("Enter an hourly price, or 0 for free."); if (!(await mentorOf(d0.mentor)).formats.includes(format)) throw new Stop("The mentor does not offer that format.");
      if (rate > 0 && !f.ready) throw new Stop("Paid sessions are not switched on yet. Set the price to 0 to book a free one."); const price = priceOf(rate, minutes, f); if (price.total > 0 && price.total < 100) throw new Stop("That price is too low to charge.");
      const offer: Offer = { by: me, start, minutes, rate, format }; const d = await change(id, (x) => { at(x, "talking", "agreed"); if (x.payment) throw new Stop("This session is already paid for.", 409); x.offer = offer; x.price = price; x.payBy = ""; x.status = "talking"; }); await release(d);
      await log(`${name} proposed ${minutes} minutes by ${format === "video" ? "video call" : "chat"} at ${utc(start)} for ${cash(price.subtotal, price.currency)}.`); break; }
    case "agree": {
      const o = d0.offer; if (!o || d0.status !== "talking") throw new Stop("There is nothing to agree to.", 409); if (o.by === me) throw new Stop("The other person has to agree to your proposal.", 403); if (b.start !== o.start || Number(b.total) !== d0.price!.total) throw new Stop("The proposal changed. Read it again.", 409); const begin = new Date(o.start).getTime(); if (begin < Date.now() + 5 * 60_000) throw new Stop("That time is too close. Propose another."); const free = d0.price!.total === 0; const until = free ? 0 : Math.min(Date.now() + 864e5, begin);
      await reserve(d0, until); let d: Deal; try { d = await change(id, (x) => { at(x, "talking"); if (x.offer?.start !== o.start || x.price?.total !== d0.price!.total || x.offer.by !== o.by) throw new Stop("The proposal changed. Read it again.", 409); x.status = "agreed"; x.payBy = free ? "" : new Date(until).toISOString(); }); } catch (e) { await release(d0); throw e; }
      await log(free ? `${name} agreed. It is free.` : `${name} agreed. ${d.learnerName} now pays to confirm.`); if (free) await book(id); break; }
    case "order": {
      need("learner"); if (!f.ready) throw new Stop("Payments are not switched on yet."); if (d0.status !== "agreed" || !d0.price?.total) throw new Stop("There is nothing to pay."); if (new Date(d0.payBy).getTime() < Date.now()) throw new Stop("The time to pay has passed. Propose a time again."); const o = await newOrder(d0.price.total, d0.price.currency, id); const d = await change(id, (x) => { at(x, "agreed"); if (x.price!.total !== o.amount) throw new Stop("The price changed. Reload.", 409); x.orders.push({ id: o.id, amount: o.amount }); }); return { order: o.id, amount: o.amount, currency: d.price!.currency, key: f.key }; }
    case "cancel": {
      const d = await change(id, (x) => { at(x, "booked"); const t = new Date(x.offer!.start).getTime(); if (me === "learner" && t - Date.now() < 864e5) throw new Stop("Within 24 hours of the start, ask the mentor to cancel."); if (me === "mentor" && Date.now() > endOf(x.offer!)) throw new Stop("This session has ended. Report a problem instead."); x.status = "cancelled"; }); await release(d); await unpair(d); await log(`${name} cancelled the session.${d.payment ? " The full amount is being refunded." : ""}`); if (d.payment) await giveBack(d, d.payment.id, d.payment.amount); break; }
    case "done": { need("mentor"); const d = await change(id, (x) => { at(x, "booked"); if (Date.now() < endOf(x.offer!)) throw new Stop("You can finish a session once its time is over."); x.status = "done"; x.doneAt = new Date().toISOString(); }); await unpair(d); await updateDoc<string[]>(`finished:${d.mentor}`, (o) => (o?.includes(id) ? o : [...(o ?? []), id])); await log(`${name} marked the session finished. ${d.learnerName} has 48 hours to report a problem.`); break; }
    case "confirm": need("learner"); await change(id, (x) => { at(x, "done"); if (x.problem && !x.problem.resolved) throw new Stop("A problem is being looked at."); x.confirmedAt ||= new Date().toISOString(); }); await log(`${name} confirmed the session took place.`); break;
    case "problem": { const t = str(b.text, 1500); if (t.length < 10) throw new Stop("Say what went wrong."); await change(id, (x) => { at(x, "booked", "done"); if (Date.now() < new Date(x.offer!.start).getTime()) throw new Stop("Use cancel before the session starts."); if (x.problem) throw new Stop("A problem was already reported."); if (x.paidOut || x.confirmedAt) throw new Stop("This session is already settled."); if (x.status === "done" && Date.now() > new Date(x.doneAt).getTime() + HOLD_MS) throw new Stop("The 48 hours to report a problem have passed."); if (me === "mentor" && x.status !== "booked") throw new Stop("This session is already finished."); x.problem = { text: t, at: new Date().toISOString(), by: me, resolved: "" }; }); await log(`${name} reported a problem. Any payment is held until it is settled.`); break; }
    case "review": { need("learner"); const stars = Math.round(Number(b.stars)), text = str(b.text, 600); if (!(stars >= 1 && stars <= 5)) throw new Stop("Choose 1 to 5."); const r: Review = { stars, text, name: d0.learnerName.split(" ")[0], at: new Date().toISOString(), req: id }; await change(id, (x) => { at(x, "done"); if (x.review) throw new Stop("You already left a review."); x.review = r; }); await updateDoc<Review[]>(`reviews:${d0.mentor}`, (o) => [r, ...(o ?? []).filter((y) => y.req !== id)].slice(0, 500)); break; }
    case "meet": { need("mentor"); const u = str(b.url, 300); let okUrl = ""; try { const x = new URL(u); if (x.protocol === "https:") okUrl = x.href; } catch {} if (!okUrl) throw new Stop("Enter a meeting link that starts with https."); await change(id, (x) => { at(x, "talking", "agreed", "booked"); x.meet = okUrl; }); break; }
    default: throw new Stop("Invalid request");
  }
  return null;
}
export const isAdmin = (uid: string | null) => Boolean(uid) && (process.env.ADMIN_IDS ?? "").split(",").map((x) => x.trim()).filter(Boolean).includes(uid!);
export async function ledger() { return (await Promise.all(((await getDoc<string[]>("deals")) ?? []).map(get))).filter((d): d is Deal => !!d).map((d) => ({ id: d.id, mentorName: d.mentorName, learnerName: d.learnerName, mentorId: d.mentor, topic: d.topic, status: d.status, start: d.offer?.start ?? "", price: d.price, money: moneyOf(d), problem: d.problem, payment: d.payment?.id ?? "", refund: d.refund, paidOut: d.paidOut })); }
export async function settle(id: string, b: Record<string, unknown>) {
  if (b.action === "paidout") { await change(id, (x) => { if (moneyOf(x) !== "due") throw new Stop("Nothing is due on that session.", 409); x.paidOut = new Date().toISOString(); }); await say(id, "system", "The mentor has been paid."); }
  else if (b.action === "retry") await retryRefunds(id);
  else if (b.action === "resolve") {
    const back = b.to === "learner"; const d = await change(id, (x) => { if (!x.problem || x.problem.resolved) throw new Stop("There is no open problem.", 409); x.problem.resolved = new Date().toISOString(); if (back) x.status = "cancelled"; else if (x.status === "booked") { x.status = "done"; x.doneAt = new Date().toISOString(); } });
    await unpair(d); await release(d); await say(id, "system", back ? "The problem was settled. The payment is being refunded." : "The problem was settled. The session stands."); if (back && d.payment) await giveBack(d, d.payment.id, d.payment.amount);
  } else throw new Stop("Invalid request");
}
