import "server-only";
/* In-memory limits: enough for one server. Use a shared store when running several. */
const hits = new Map<string, { n: number; until: number }>();
export function allow(key: string, max: number, ms = 3600_000) { const now = Date.now(); if (hits.size > 20_000) for (const [k, v] of hits) if (v.until < now) hits.delete(k); if (hits.size > 40_000) hits.clear(); const h = hits.get(key); if (!h || h.until < now) { hits.set(key, { n: 1, until: now + ms }); return true; } return ++h.n <= max; }
export const ip = (req: Request) => req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
