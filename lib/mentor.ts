import { href } from "./profile";
import { DATA_IMG } from "./resolve";

export const TOPICS = ["Web development", "Mobile apps", "AI and machine learning", "Data", "Cloud and DevOps", "Security", "Games", "Hardware and robotics", "Blockchain", "Design", "Product", "Career and interviews", "Open source", "Startups"];
export const FORMATS = { chat: "Chat", video: "Video call" } as const;
export type Format = keyof typeof FORMATS;
export const LENGTHS = [30, 60, 90, 120];
export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export interface Mentor { name: string; photo: string; headline: string; bio: string; topics: string[]; languages: string; links: { github: string; linkedin: string; website: string }; rate: number; formats: Format[]; days: number[]; from: string; to: string; tz: string; meet: string; live: boolean; since: string }
export interface Connected { github?: { login: string; url: string }; linkedin?: { name: string } }
export interface Review { stars: number; text: string; name: string; at: string; req: string }
/* What anyone may see: no user id and no meeting link. */
export interface PublicMentor extends Omit<Mentor, "meet" | "live"> { handle: string; connected: Connected; stars: number; reviews: Review[]; sessions: number; folio: boolean; projects: { id: string; title: string; blurb: string; tint: string }[] }
export interface Fees { learner: number; mentor: number; currency: string; ready: boolean; key?: string }
export interface Price { subtotal: number; learnerFee: number; mentorFee: number; total: number; payout: number; currency: string }
export interface Offer { by: "mentor" | "learner"; start: string; minutes: number; rate: number; format: Format }
export type Status = "sent" | "talking" | "agreed" | "booked" | "done" | "declined" | "withdrawn" | "cancelled";
export interface Deal {
  id: string; mentor: string; learner: string; mentorName: string; learnerName: string; mentorHandle: string; topic: string; pitch: string; project: { title: string; url: string } | null; times: string[]; minutes: number; format: Format; at: string; last: string; status: Status;
  offer: Offer | null; price: Price | null; payBy: string; orders: { id: string; amount: number }[]; payment: { id: string; order: string; amount: number; at: string } | null; refund: { state: "pending" | "done"; amount: number; payment: string; at: string }[]; paidOut: string; meet: string;
  doneAt: string; confirmedAt: string; problem: { text: string; at: string; by: "mentor" | "learner"; resolved: string } | null; review: Review | null; seen: Record<string, string>;
}
export type View = Omit<Deal, "mentor" | "learner" | "orders" | "seen"> & { role: "mentor" | "learner"; unread: boolean; money: Money };
export type Money = "none" | "unpaid" | "held" | "due" | "paid out" | "refunding" | "refunded";
export interface Message { id: string; at: string; by: "mentor" | "learner" | "system"; text: string }
export const OPEN: Status[] = ["sent", "talking", "agreed", "booked"];
export const STATUS: Record<Status, string> = { sent: "New pitch", talking: "Talking", agreed: "Waiting for payment", booked: "Booked", done: "Finished", declined: "Declined", withdrawn: "Withdrawn", cancelled: "Cancelled" };
export const HOLD_MS = 48 * 3600_000;
export const blankMentor = (name = ""): Mentor => ({ name, photo: "", headline: "", bio: "", topics: [], languages: "", links: { github: "", linkedin: "", website: "" }, rate: 0, formats: ["chat"], days: [], from: "18:00", to: "21:00", tz: "", meet: "", live: false, since: "" });

/* All money is in the smallest unit (paise, cents) so nothing is lost to rounding. */
export function priceOf(rate: number, minutes: number, f: Pick<Fees, "learner" | "mentor" | "currency">): Price {
  const subtotal = Math.round((rate * 100 * minutes) / 60), learnerFee = Math.round((subtotal * f.learner) / 100), mentorFee = Math.round((subtotal * f.mentor) / 100);
  return { subtotal, learnerFee, mentorFee, total: subtotal + learnerFee, payout: subtotal - mentorFee, currency: f.currency };
}
export const cash = (n: number, c: string) => n === 0 ? "Free" : new Intl.NumberFormat(c === "INR" ? "en-IN" : "en", { style: "currency", currency: c, minimumFractionDigits: n % 100 ? 2 : 0, maximumFractionDigits: 2 }).format(n / 100);
export const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
export const endOf = (o: Offer) => new Date(o.start).getTime() + o.minutes * 60_000;
export function moneyOf(d: Deal, now = Date.now()): Money {
  if (!d.price?.total) return "none"; if (d.refund.some((r) => r.payment === d.payment?.id)) return d.refund.every((r) => r.state === "done") ? "refunded" : "refunding"; if (!d.payment) return "unpaid"; if (d.paidOut) return "paid out";
  if (d.status !== "done" || (d.problem && !d.problem.resolved)) return "held"; return d.confirmedAt || d.problem?.resolved || now > new Date(d.doneAt).getTime() + HOLD_MS ? "due" : "held";
}
const s = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const clock = (v: unknown, d: string) => (typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : d);
export function cleanMentor(v: Record<string, unknown>, old: Mentor): Mentor {
  const l = (v.links ?? {}) as Record<string, unknown>; const photo = typeof v.photo === "string" && v.photo.length < 400_000 && DATA_IMG.test(v.photo) ? v.photo : ""; const rate = Math.round(Number(v.rate)); const pick = <T,>(a: unknown, from: readonly T[]) => from.filter((x) => Array.isArray(a) && a.includes(x)); let tz = s(v.tz, 60); try { new Intl.DateTimeFormat("en", { timeZone: tz || "UTC" }); } catch { tz = ""; }
  return { name: s(v.name, 80), photo, headline: s(v.headline, 140), bio: s(v.bio, 3000), topics: pick(v.topics, TOPICS).slice(0, 6), languages: s(v.languages, 120), links: { github: href(s(l.github, 200)), linkedin: href(s(l.linkedin, 200)), website: href(s(l.website, 200)) }, rate: Number.isFinite(rate) ? Math.min(Math.max(rate, 0), 1_000_000) : 0, formats: pick(v.formats, Object.keys(FORMATS) as Format[]), days: pick(v.days, [0, 1, 2, 3, 4, 5, 6]), from: clock(v.from, "18:00"), to: clock(v.to, "21:00"), tz, meet: /^https:/i.test(href(s(v.meet, 300))) ? href(s(v.meet, 300)) : "", live: v.live === true, since: old.since };
}
/* Everything needed before a profile can be listed. */
export function gaps(m: Mentor, c: Connected): string[] {
  const g: string[] = []; if (!m.name) g.push("your name"); if (m.headline.length < 10) g.push("a headline"); if (m.bio.length < 80) g.push("a bio of at least 80 characters"); if (!m.topics.length) g.push("one topic"); if (!m.formats.length) g.push("chat or video"); if (!m.days.length) g.push("the days you are free"); if (!Object.values(m.links).some(Boolean) && !c.github) g.push("a LinkedIn, GitHub or website link"); if (m.formats.includes("video") && !m.meet) g.push("a meeting link for video calls"); return g;
}
export function hours(m: Pick<Mentor, "days" | "from" | "to" | "tz">) { return m.days.length ? `${m.days.map((d) => DAYS[d]).join(", ")}, ${m.from} to ${m.to}${m.tz ? ` (${m.tz.replace(/_/g, " ")})` : ""}` : "Ask for times"; }
