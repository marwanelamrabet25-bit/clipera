const complet = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" });
/** « 27 janvier 2027 », à l'heure de Paris, sans coupure de ligne. */
export const jour = (d: string | null | undefined) => (d ? complet.format(new Date(d)).replace(/^1 /, "1er ").replace(/ /g, "\u00a0") : "");
/** « 27 janvier » */
export const jourCourt = (d: string | null | undefined) => jour(d).replace(/\u00a0\d{4}$/, "");
