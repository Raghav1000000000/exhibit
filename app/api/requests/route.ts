import { answer } from "@/lib/answer";
import { Stop, dealsOf, pitch, view } from "@/lib/deals";
import { allow } from "@/lib/limit";
import { body, me } from "@/lib/session";
export const GET = () => answer(async () => { const u = await me(); if (!u) throw new Stop("Sign in first", 401); return (await dealsOf(u.uid)).map((d) => view(d, u.uid)); });
export const POST = (req: Request) => answer(async () => { const u = await me(); if (!u) throw new Stop("Sign in first", 401); const b = await body(req); if (!b) throw new Stop("Invalid request"); if (!allow(`pitch:${u.uid}`, 15, 864e5)) throw new Stop("Too many requests today.", 429); return { id: (await pitch(u.uid, u.name, b)).id }; });
