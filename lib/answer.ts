import "server-only";
import { NextResponse } from "next/server";
import { Stop } from "./deals";
export const json = (v: unknown, status = 200) => NextResponse.json(v, { status, headers: { "Cache-Control": "no-store" } });
export async function answer(fn: () => Promise<unknown>) { try { return json(await fn()); } catch (e) { if (e instanceof Stop) return json({ error: e.message }, e.status); console.error(e); return json({ error: "Something went wrong. Try again." }, 500); } }
