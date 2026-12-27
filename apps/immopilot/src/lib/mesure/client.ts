import { CHEMIN, type EvenementNavigateur, type Lieu } from "./evenements";
/** Mesure sans cookie ni stockage : l'identifiant de visite vit dans la mémoire de la page et disparaît quand on la ferme. */
let visite: string | null = null, variante: string | null = null;
/** Pendant un test A/B, la version affichée suit la visite jusqu'à l'inscription. */
export const retenirVariante = (v: string | null) => { variante = v; };
export const varianteVue = () => variante;
/** Le visiteur a demandé à ne pas être suivi : on ne compte rien. */
const refuse = () => { const n = navigator as Navigator & { globalPrivacyControl?: boolean }; return n.globalPrivacyControl === true || n.doNotTrack === "1"; };
export function mesurer(evenement: EvenementNavigateur, details: { lieu?: Lieu; formule?: "mensuel" | "annuel" } = {}) {
  if (typeof window === "undefined" || refuse() || !crypto.randomUUID || !CHEMIN.test(window.location.pathname)) return;
  visite ??= crypto.randomUUID(); const corps = JSON.stringify({ evenement, visite, chemin: window.location.pathname, variante, ...details });
  try { if (!navigator.sendBeacon?.("/api/mesure", new Blob([corps], { type: "application/json" }))) void fetch("/api/mesure", { method: "POST", body: corps, headers: { "Content-Type": "application/json" }, keepalive: true }).catch(() => {}); } catch { /* la mesure ne doit jamais gêner la visite */ }
}
