import type { EvenementNavigateur, Lieu } from "./evenements";
/** Mesure sans cookie ni stockage : l'identifiant de visite vit dans la mémoire de la page et disparaît quand on la ferme. */
let visite: string | null = null;
export const visiteId = () => (visite ??= typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}`);
/** Le visiteur a demandé à ne pas être suivi : on ne compte rien. */
const refuse = () => { const n = navigator as Navigator & { globalPrivacyControl?: boolean }; return n.globalPrivacyControl === true || n.doNotTrack === "1"; };
export function mesurer(evenement: EvenementNavigateur, details: { lieu?: Lieu; formule?: "mensuel" | "annuel" } = {}) {
  if (typeof window === "undefined" || refuse()) return;
  const corps = JSON.stringify({ evenement, visite: visiteId(), chemin: window.location.pathname, variante: document.documentElement.dataset.variante ?? null, ...details });
  try { if (!navigator.sendBeacon?.("/api/mesure", new Blob([corps], { type: "application/json" }))) void fetch("/api/mesure", { method: "POST", body: corps, headers: { "Content-Type": "application/json" }, keepalive: true }).catch(() => {}); } catch { /* la mesure ne doit jamais gêner la visite */ }
}
