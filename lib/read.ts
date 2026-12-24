import { analyse, type Intake, type SrcFile } from "./analyze";
import type { Project } from "./data";
import { buildFromSite, fromGithub, fromSite, fromZip, shrink, type Step } from "./intake";
export type Source = "github" | "zip" | "url" | "design" | "docs" | "manual";
/* One way to read a source, used for a first import and for every update. */
export async function read(src: Source, ref: string, files: File[], base: Intake, say: Step): Promise<Omit<Project, "id">> {
  let p;
      if (src === "github") { const g = await fromGithub(ref, say); say("Checking what was found"); p = analyse(g.files, { ...base, blurb: base.blurb || g.description }); }
      else if (src === "zip") { const z = await fromZip(files[0], say); say("Checking what was found"); p = analyse(z, base); }
      else if (src === "url") { p = buildFromSite(await fromSite(ref.trim(), say), base); }
      else if (src === "design") { const shots: string[] = []; for (const x of files) { say(`Preparing ${x.name}`, shots.length + 1, files.length); shots.push(await shrink(x)); } p = analyse([], { ...base, shots }); }
      else if (src === "docs") { const l: SrcFile[] = []; for (const x of files) { if (x.size > 1_000_000) throw new Error(`${x.name} is over 1 MB.`); say(`Reading ${x.name}`, l.length + 1, files.length); l.push({ path: x.name, text: await x.text() }); } if (l.length && !l.some((x) => /^readme/i.test(x.path))) l[0] = { ...l[0], path: l[0].path }; const main = l.find((x) => /^readme/i.test(x.path)) ?? l[0]; p = analyse(l.map((x) => (x === main ? { ...x, path: /^readme/i.test(x.path) ? x.path : `README.md` } : x)), base); const rename = (v: string) => (v === "README.md" ? main.path : v); p.analysis.files = p.analysis.files.map(rename); p.analysis.exhibits = p.analysis.exhibits.map((e) => ({ ...e, file: rename(e.file), note: e.note.replace("README", "Document") })); p.analysis.features.forEach((x) => (x.body = x.body.replace("the README", "the document"))); p.analysis.insights = p.analysis.insights.filter((x) => !/README/.test(x.title)); }
      else p = analyse([], base);
  return p;
}
