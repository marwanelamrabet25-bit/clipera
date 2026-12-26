export type SP = Record<string, string | string[] | undefined>;
export const PAGE_SIZE = 25;
export type ListParams = { q: string; sort: string | null; asc: boolean; page: number; f: Record<string, string[]>; all?: boolean };
/** Lecture des paramètres d'une liste depuis l'adresse : recherche, tri, page, filtres. */
export function listParams(sp: SP, filters: string[] = []): ListParams {
  const one = (k: string) => { const v = sp[k]; return (Array.isArray(v) ? v[0] : v) ?? ""; };
  return { q: one("q").slice(0, 100), sort: one("tri").replace(/^-/, "") || null, asc: !one("tri").startsWith("-"), page: Math.max(1, Math.min(10_000, parseInt(one("page")) || 1)), f: Object.fromEntries(filters.map((k) => [k, one(k).split(",").filter(Boolean).slice(0, 20)])) };
}
export const like = (q: string) => `%${q.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[%_\\]/g, " ").trim().split(/\s+/).join("%")}%`;
