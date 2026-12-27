/** Chemin interne uniquement : jamais de redirection vers un autre site. */
export function safePath(v: unknown, fallback = "/tableau-de-bord"): string {
  if (typeof v !== "string" || !v) return fallback;
  let p = v;
  try { if (/^https?:\/\//i.test(p)) { const u = new URL(p); const site = new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://127.0.0.1:3100"); if (u.origin !== site.origin) return fallback; p = u.pathname + u.search; } } catch { return fallback; }
  return p.startsWith("/") && !p.startsWith("//") && !/[\\\u0000-\u001f]/.test(p) ? (p === "/" ? fallback : p) : fallback;
}
/** Le chemin d'une invitation, et rien d'autre. */
export const invitationDans = (v: unknown): string | null => { const p = safePath(v, ""); return /^\/invitation\/[\w-]{1,200}$/.test(p) ? p : null; };
