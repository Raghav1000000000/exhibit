import { notFound } from "next/navigation";
import { FolioPage } from "@/components/published";
import { Opened } from "@/components/reader";
import { publicSite } from "@/lib/public";
export const dynamic = "force-dynamic";
type A = { params: Promise<{ handle: string }> };
export async function generateMetadata({ params }: A) { const s = await publicSite((await params).handle); return s?.folio.site ? { title: { absolute: s.folio.name }, description: s.folio.line } : {}; }
export default async function P({ params }: A) { const { handle } = await params; const s = await publicSite(handle); if (!s?.folio.site) notFound(); return <><FolioPage f={s.folio} who={s.profile} projects={s.projects} handle={handle} /><Opened handle={handle} /></>; }
