/**
 * MESURE DE LA PUBLICITÉ — BALISE GOOGLE
 * ──────────────────────────────────────
 * Identifiant de la balise Google (Google Analytics 4). Il est public par nature : il figure dans le code de tout site qui l'utilise.
 * Mettre `null` pour retirer la balise ; le bandeau cookies disparaît alors avec elle.
 *
 * La balise n'est chargée qu'après « Tout accepter » (src/lib/consent.ts). Avant ce choix, ou en cas de refus,
 * aucune requête ne part vers Google. Les adresses autorisées sont dans next.config.ts (Content-Security-Policy).
 */
export const GOOGLE_TAG_ID: string | null = "G-9SG0BVWJ7E";

/** Durée de vie maximale des cookies de mesure : 13 mois. */
export const COOKIE_MAX_AGE = 395 * 24 * 60 * 60;

/** Le choix du visiteur (accord ou refus) est gardé 6 mois, puis redemandé : bonne pratique recommandée par la CNIL. */
export const CONSENT_MAX_AGE = 182 * 24 * 60 * 60 * 1000;
