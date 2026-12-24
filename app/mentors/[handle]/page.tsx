import { notFound } from "next/navigation";
import { MentorPage } from "@/components/mentors";
import { mentorByHandle } from "@/lib/deals";
import { fees } from "@/lib/pay";
export const dynamic = "force-dynamic";
type A = { params: Promise<{ handle: string }> };
export async function generateMetadata({ params }: A) { const m = await mentorByHandle((await params).handle); return m ? { title: m.card.name, description: m.card.headline } : {}; }
export default async function P({ params }: A) { const m = await mentorByHandle((await params).handle); if (!m) notFound(); return <MentorPage m={m.card} fees={fees()} />; }
