import "server-only";
import type { Session } from "./session";
/** Liens signés (1 h) pour des photos privées. */
export async function signPhotos(s: Session, paths: (string | null | undefined)[]): Promise<Record<string, string>> {
  const list = [...new Set(paths.filter((p): p is string => !!p))]; if (!list.length) return {};
  const { data } = await s.db.storage.from("photos").createSignedUrls(list, 3600);
  return Object.fromEntries((data ?? []).filter((d) => d.signedUrl && d.path).map((d) => [d.path!, d.signedUrl!]));
}
