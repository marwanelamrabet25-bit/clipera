import type { Experience } from "../../content/experience.ts";
/** Robots et outils de contrôle : ils voient toujours la version de référence, et ne comptent pas dans les visites. */
export const ROBOT = /bot|crawl|spider|slurp|preview|monitor|lighthouse|pagespeed|headless|facebookexternalhit|whatsapp|curl|wget|python|axios|node-fetch|go-http/i;

/** Attribue une version sans rien écrire sur l'appareil : le même visiteur retombe sur la même tant que son réseau et son navigateur ne changent pas. */
export function attribuer(empreinte: string, x: Experience): string {
  if (!x.active || x.variantes.length < 2) return x.variantes[0].id;
  let h = 2166136261; for (const c of `${x.id}|${empreinte}`) { h ^= c.codePointAt(0)!; h = Math.imul(h, 16777619); }
  h ^= h >>> 16; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); h ^= h >>> 16;
  return x.variantes[(h >>> 0) % x.variantes.length].id;
}

/** Visites qu'il faut par version pour voir une amélioration d'un quart (20 % → 25 %), avec 5 % de risque de se tromper et 80 % de chances de la voir. */
export function visitesNecessaires(taux: number, gain = 0.25): number {
  const p = Math.min(Math.max(taux, 0.005), 0.7), q = Math.min(p * (1 + gain), 0.95), m = (p + q) / 2;
  return Math.ceil((1.96 * Math.sqrt(2 * m * (1 - m)) + 0.8416 * Math.sqrt(p * (1 - p) + q * (1 - q))) ** 2 / (q - p) ** 2);
}
export type Resultat = { visites: number; reussites: number };
export const JOURS_MINIMUM = 14; // deux semaines complètes : les jours de la semaine ne se ressemblent pas
/** Plus on compare de versions, plus il est facile de se tromper : l'exigence monte avec leur nombre. */
const SEUILS = [1.96, 2.24, 2.39, 2.5, 2.58];
/** Compare une version à la référence. Ne conclut jamais avant la durée et le nombre de visites prévus. */
export function comparer(reference: Resultat, version: Resultat, jours: number, versions = 1): { etat: "attendre" | "egal" | "mieux" | "moins"; texte: string } {
  const besoin = visitesNecessaires(reference.visites ? reference.reussites / reference.visites : 0.05), moins = Math.min(reference.visites, version.visites);
  if (jours < JOURS_MINIMUM || moins < besoin) return { etat: "attendre", texte: `Trop tôt pour conclure : ${moins.toLocaleString("fr-FR")} visites sur ${besoin.toLocaleString("fr-FR")} nécessaires par version${jours < JOURS_MINIMUM ? `, et deux semaines au minimum` : ""}.` };
  const a = reference.reussites / reference.visites, b = version.reussites / version.visites, m = (reference.reussites + version.reussites) / (reference.visites + version.visites);
  const z = (b - a) / Math.sqrt(m * (1 - m) * (1 / reference.visites + 1 / version.visites) || Infinity);
  if (Math.abs(z) < SEUILS[Math.min(versions, SEUILS.length) - 1]) return { etat: "egal", texte: "Aucune différence nette. Gardez la version de référence." };
  return z > 0 ? { etat: "mieux", texte: "Cette version fait mieux que la référence, et l’écart n’est pas dû au hasard." } : { etat: "moins", texte: "Cette version fait moins bien que la référence." };
}
