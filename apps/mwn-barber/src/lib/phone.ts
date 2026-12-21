import { parsePhoneNumberFromString } from "libphonenumber-js/min";

/** Normalise un numéro (français par défaut) au format international E.164, ou null s'il est invalide. */
export function normalizePhone(input: string): string | null {
  const raw = input.trim();
  if (!raw) return null;
  const p = parsePhoneNumberFromString(raw, "FR");
  if (!p || !p.isValid()) return null;
  return p.number;
}

/** Affichage lisible : +33612345678 → 06 12 34 56 78 (numéros français), sinon format international. */
export function formatPhone(e164: string | null | undefined): string {
  if (!e164) return "";
  const p = parsePhoneNumberFromString(e164);
  if (!p) return e164;
  return p.country === "FR" ? p.formatNational() : p.formatInternational();
}
