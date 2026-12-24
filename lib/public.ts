import "server-only";
import { getDoc } from "./db";
import { blankProfile, publicProfile } from "./profile";
import { resolve, strip } from "./resolve";
import type { Saved } from "./store";
export async function publicSite(handle: string) {
  if (!/^[a-z0-9-]{1,60}$/.test(handle)) return null;
  const uid = await getDoc<string>(`handle:${handle}`); if (!uid || (await getDoc(`disabled:${uid}`))) return null;
  const s = await getDoc<Saved>(`ws:${uid}`); if (!s) return null;
  try {
    const live = new Set(s.folio.published); const projects = s.projects.filter((p) => live.has(p.id)).map((p) => strip(resolve(p, s.drafts)));
    return { uid, profile: publicProfile({ ...blankProfile(), ...s.profile }), projects, folio: { ...s.folio, hidden: s.folio.hidden, order: s.folio.order.filter((x) => live.has(x)) } };
  } catch { return null; }
}
