/** Normalisation de texte pour la comparaison (jamais pour l'affichage). */

export function foldAccents(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

const LEGAL_FORMS = new Set([
  "sarl", "sas", "sasu", "eurl", "sa", "sci", "snc", "eirl", "ei", "earl", "gaec", "scop", "scp", "selarl",
  "selas", "sca", "scs", "gie", "micro", "entreprise", "ets", "etablissements", "etablissement", "societe", "ste",
]);

const STOP_WORDS = new Set(["le", "la", "les", "l", "de", "du", "des", "d", "et", "a", "au", "aux", "en", "chez", "the"]);

/** Nom normalisé : minuscules, sans accents ni ponctuation, sans forme juridique. */
export function normalizeName(name: string): string {
  const base = foldAccents(name.toLowerCase())
    .replace(/&/g, " et ")
    .replace(/['’`]/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  return base
    .split(/\s+/)
    .filter((w) => w && !LEGAL_FORMS.has(w))
    .join(" ");
}

export function nameTokens(name: string): string[] {
  return normalizeName(name)
    .split(" ")
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w));
}

function trigrams(s: string): Set<string> {
  const out = new Set<string>();
  for (const word of s.split(" ")) {
    if (!word) continue;
    const padded = `  ${word} `;
    for (let i = 0; i < padded.length - 2; i++) out.add(padded.slice(i, i + 3));
  }
  return out;
}

/** Similarité trigramme (même principe que pg_trgm), entre 0 et 1. */
export function trigramSimilarity(a: string, b: string): number {
  const ta = trigrams(normalizeName(a));
  const tb = trigrams(normalizeName(b));
  if (ta.size === 0 || tb.size === 0) return 0;
  let inter = 0;
  for (const t of ta) if (tb.has(t)) inter++;
  return inter / (ta.size + tb.size - inter);
}

/**
 * Similarité de noms combinant trigrammes et inclusion de mots :
 * « Boulangerie Dupont » et « Dupont » sont proches, « Garage Martin » et « Garage Petit » ne le sont pas.
 */
export function nameSimilarity(a: string, b: string): number {
  const tri = trigramSimilarity(a, b);
  const ta = new Set(nameTokens(a));
  const tb = new Set(nameTokens(b));
  if (ta.size === 0 || tb.size === 0) return tri;
  let inter = 0;
  for (const t of ta) if (tb.has(t)) inter++;
  const containment = inter / Math.min(ta.size, tb.size);
  return Math.max(tri, containment * 0.9);
}

export function truncate(s: string, max: number): string {
  return s.length <= max ? s : `${s.slice(0, max - 1).trimEnd()}…`;
}

/** Met une majuscule aux mots d'un texte tout en capitales (fréquent dans SIRENE). */
export function smartTitleCase(s: string): string {
  if (!s) return s;
  const letters = s.replace(/[^A-Za-zÀ-ÿ]/g, "");
  const upperRatio = letters ? letters.replace(/[^A-ZÀ-Þ]/g, "").length / letters.length : 0;
  if (upperRatio < 0.8) return s;
  const small = new Set(["de", "du", "des", "la", "le", "les", "et", "en", "au", "aux", "sur", "sous", "d", "l"]);
  return s
    .toLowerCase()
    .split(/(\s+|-|')/)
    .map((part, i) => {
      if (/^(\s+|-|')$/.test(part) || !part) return part;
      if (i > 0 && small.has(part)) return part;
      if (/^(sarl|sas|sasu|eurl|sci|snc|eirl|sa)$/.test(part)) return part.toUpperCase();
      return part.charAt(0).toUpperCase() + part.slice(1);
    })
    .join("");
}
