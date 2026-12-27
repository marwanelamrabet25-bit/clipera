/** Espaces insécables du français : « », ? ! : ; €, heures et nombres. Aucune ligne ne commence par un point d'interrogation. */
const NB = "\u00a0";
export const nb = (s: string) => s.replace(/ ([?!:;»€%])/g, `${NB}$1`).replace(/« /g, `«${NB}`).replace(/(\d) (\d{3})\b/g, `$1${NB}$2`).replace(/(\d+) (h|jours|mois|minutes|€)\b/g, `$1${NB}$2`).replace(/\b(n°|M\.|Mme) /g, `$1${NB}`).replace(/(\d) h (\d\d)/g, `$1${NB}h${NB}$2`);
export function typo<T>(x: T): T { return (typeof x === "string" ? nb(x) : Array.isArray(x) ? x.map(typo) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, k === "href" || k === "id" || k === "nom" ? v : typo(v)])) : x) as T; }
