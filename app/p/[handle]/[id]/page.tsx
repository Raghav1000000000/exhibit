import { notFound } from "next/navigation";
import { ProjectPage } from "@/components/published";
import { NoteForm, Opened } from "@/components/reader";
import { publicSite } from "@/lib/public";
export const dynamic = "force-dynamic";
type A = { params: Promise<{ handle: string; id: string }> };
export async function generateMetadata({ params }: A) { const { handle, id } = await params; const s = await publicSite(handle); const p = s?.projects.find((x) => x.id === id); return p ? { title: { absolute: p.title }, description: p.text.summary.plain } : {}; }
export default async function P({ params }: A) { const { handle, id } = await params; const s = await publicSite(handle); const p = s?.projects.find((x) => x.id === id); if (!s || !p) notFound(); return <><ProjectPage p={p} f={s.folio} handle={handle} />{s.profile.notes && <NoteForm handle={handle} id={id} to={s.folio.name} />}<Opened handle={handle} id={id} /></>; }
