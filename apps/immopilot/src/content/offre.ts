/** L'offre unique de PILOT IMMO. Ces montants sont ceux qui sont affichés ET ceux qui sont vérifiés chez Stripe avant chaque inscription. */
export const ESSAI_JOURS = 30;
export const RAPPEL_JOURS = 3;
export const OFFRE = "PILOT IMMO, Accès complet";
export type Formule = "mensuel" | "annuel";
export const FORMULES: Record<Formule, { cle: Formule; titre: string; centimes: number; intervalle: "month" | "year"; lookup: string; parPeriode: string; frequence: string }> = {
  annuel: { cle: "annuel", titre: "Annuel", centimes: 14990, intervalle: "year", lookup: "pilot_immo_annuel", parPeriode: "par an", frequence: "une fois par an, en un seul paiement" },
  mensuel: { cle: "mensuel", titre: "Mensuel", centimes: 1990, intervalle: "month", lookup: "pilot_immo_mensuel", parPeriode: "par mois", frequence: "chaque mois" },
};
export const estFormule = (x: unknown): x is Formule => x === "mensuel" || x === "annuel";
export const prix = (centimes: number) => (centimes / 100).toLocaleString("fr-FR", { style: "currency", currency: "EUR", minimumFractionDigits: centimes % 100 ? 2 : 0 });
/** Le seul écart affiché : douze mensualités moins un paiement annuel. */
export const ECONOMIE = FORMULES.mensuel.centimes * 12 - FORMULES.annuel.centimes;
export const montant = (f: Formule) => `${prix(FORMULES[f].centimes)} ${FORMULES[f].parPeriode}`;
