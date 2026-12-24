import type JSZip from "jszip";
import { analyse, keepPath, priority, readable, type Intake, type SrcFile } from "./analyze";
import type { Project } from "./data";

export type Step = (label: string, done?: number, total?: number) => void;
export const parseRepo = (s: string) => { const m = s.trim().match(/^(?:https?:\/\/)?(?:www\.)?(?:github\.com\/)?([\w.-]+)\/([\w.-]+?)(?:\.git)?(?:[/#?].*)?$/i); return m ? { owner: m[1], repo: m[2] } : null; };

export async function fromGithub(ref: string, step: Step) {
  const r = parseRepo(ref); if (!r) throw new Error("Enter a repository link, such as github.com/owner/name.");
  const api = async (p: string) => { let x: Response; try { x = await fetch(`https://api.github.com/repos/${r.owner}/${r.repo}${p}`, { headers: { Accept: "application/vnd.github+json" } }); } catch { throw new Error("GitHub could not be reached. Check your connection."); } if (x.status === 404 || x.status === 451) throw new Error("That repository was not found. It may be private. Upload it as a ZIP instead."); if (x.status === 403 || x.status === 429) throw new Error("GitHub's hourly limit was reached. Try again later or upload a ZIP."); if (x.status === 409) throw new Error("That repository is empty."); if (!x.ok) throw new Error("GitHub could not return that repository."); return x.json(); };
  step("Finding the repository"); const meta = await api(""); step("Listing files");
  const tree = await api(`/git/trees/${encodeURIComponent(meta.default_branch)}?recursive=1`);
  const all = (tree.tree as { path: string; type: string; size?: number }[]).filter((t) => t.type === "blob" && keepPath(t.path)); if (!all.length) throw new Error("That repository has no files to read.");
  const want = all.filter((t) => readable(t.path) && (t.size ?? 0) < (t.path.endsWith(".ipynb") ? 4_000_000 : 150_000)).sort((a, b) => priority(b.path) - priority(a.path)).slice(0, 250);
  const text = new Map<string, string>(); let i = 0, done = 0;
  await Promise.all(Array.from({ length: 6 }, async () => { while (i < want.length) { const f = want[i++]; try { const x = await fetch(`https://raw.githubusercontent.com/${r.owner}/${r.repo}/${encodeURIComponent(meta.default_branch)}/${f.path.split("/").map(encodeURIComponent).join("/")}`); if (x.ok) text.set(f.path, await x.text()); } catch {} step(`Reading ${f.path}`, ++done, want.length); } }));
  if (want.length && !text.size) throw new Error("The files could not be read from GitHub. Try again.");
  return { files: all.map((f): SrcFile => ({ path: f.path, text: text.get(f.path) })), description: (meta.description as string | null) ?? "", name: meta.name as string };
}
export async function fromZip(file: File, step: Step): Promise<SrcFile[]> {
  if (file.size > 80_000_000) throw new Error("That ZIP is over 80 MB. Leave out build folders and try again.");
  step("Opening the ZIP"); const Zip = (await import("jszip")).default; let z: JSZip; try { z = await Zip.loadAsync(file); } catch { throw new Error("That file could not be opened as a ZIP."); }
  let E = Object.values(z.files).filter((f) => !f.dir).map((f) => ({ f, path: f.name }));
  const root = E[0]?.path.split("/")[0]; if (root && E.every((e) => e.path.startsWith(root + "/"))) E = E.map((e) => ({ ...e, path: e.path.slice(root.length + 1) }));
  E = E.filter((e) => keepPath(e.path)).slice(0, 20_000); if (!E.length) throw new Error("No project files were found in that ZIP.");
  const size = (f: JSZip.JSZipObject) => (f as unknown as { _data?: { uncompressedSize?: number } })._data?.uncompressedSize ?? 0;
  const want = new Set(E.filter((e) => readable(e.path) && size(e.f) < (e.path.endsWith(".ipynb") ? 6_000_000 : 200_000)).sort((a, b) => priority(b.path) - priority(a.path)).slice(0, 500).map((e) => e.path)); const out: SrcFile[] = []; let n = 0;
  for (const e of E) { if (want.has(e.path)) { step(`Reading ${e.path}`, ++n, want.size); out.push({ path: e.path, text: await e.f.async("string") }); } else out.push({ path: e.path }); }
  return out;
}
export async function fromSite(url: string, step: Step) {
  step("Reading the page"); const r = await fetch("/api/site", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url }) }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error ?? "The page could not be read.");
  return j as { url: string; html: string };
}
export function shrink(file: File, max = 1200): Promise<string> {
  return new Promise((ok, no) => { if (!/^image\/(png|jpeg|webp)$/.test(file.type)) return no(new Error(`${file.name} is not a PNG, JPG or WebP image.`)); const u = URL.createObjectURL(file); const im = new Image(); im.onerror = () => { URL.revokeObjectURL(u); no(new Error(`${file.name} could not be opened.`)); }; im.onload = () => { const k = Math.min(1, max / Math.max(im.width, im.height)); const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k)); const g = c.getContext("2d")!; g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL("image/jpeg", 0.82)); }; im.src = u; });
}
export function buildFromSite(site: { url: string; html: string }, i: Intake): Omit<Project, "id"> {
  const d = new DOMParser().parseFromString(site.html, "text/html"); d.querySelectorAll("script,style,noscript,svg,template").forEach((e) => e.remove());
  const desc = d.querySelector('meta[name="description"],meta[property="og:description"]')?.getAttribute("content")?.trim() ?? "";
  const t = (e: Element) => (e.textContent ?? "").replace(/\s+/g, " ").trim(); const heads = [...new Set([...d.querySelectorAll("h1,h2,h3")].map(t))].filter((x) => x.length > 2 && x.length < 90).slice(0, 12);
  const p = analyse([], { ...i, blurb: i.blurb || desc });
  p.analysis.exhibits = [{ id: "01", file: site.url, note: "Headings on the page", code: heads.join("\n") || "(no headings found)" }]; if (desc) p.analysis.exhibits.push({ id: "02", file: site.url, note: "Page description", code: desc.slice(0, 500) });
  p.analysis.features = heads.slice(0, 8).map((h) => ({ title: h, body: "A heading on the page. Not checked further.", ex: "01" }));
  p.analysis.facts = [["Headings", String(heads.length)], ["Links", String(d.querySelectorAll("a[href]").length)], ["Images", String(d.querySelectorAll("img").length)], ["Forms", String(d.querySelectorAll("form").length)]]; p.analysis.files = [site.url]; p.readiness.Evidence = 1;
  const missing = [...d.querySelectorAll("img")].filter((m) => !m.hasAttribute("alt")).length; if (missing) p.analysis.quality.push({ title: `${missing} ${missing === 1 ? "image has" : "images have"} no alternative text`, body: "People using screen readers will miss them.", kind: "warn" });
  if (!desc) p.analysis.quality.push({ title: "No page description", body: "Search results and link previews will have nothing to show.", kind: "warn" }); if (!heads.length) p.analysis.insights.push({ title: "Little text was found", body: "The page may build itself with JavaScript, which is not run here.", kind: "warn" });
  return p;
}
