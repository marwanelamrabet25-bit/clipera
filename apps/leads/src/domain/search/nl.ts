/**
 * Analyse déterministe d'une recherche en langage naturel
 * (« restaurants sans site à Lyon », « garages dans le 69 avec téléphone »).
 *
 * Elle sert de solution sans IA et de garde-fou : tout élément non compris est signalé, jamais deviné.
 * Le résultat est un BROUILLON présenté à l'utilisateur ; la recherche n'est lancée qu'après validation.
 */
import { CATEGORIES } from "@/domain/categories/catalog";
import { DEPARTMENTS, REGIONS } from "@/domain/geo/france";
import type { ResultFilters } from "./params";

export type ParsedLocation =
  | { kind: "none" }
  | { kind: "city"; names: string[]; radiusKm?: number }
  | { kind: "postal_code"; codes: string[] }
  | { kind: "department"; codes: string[] }
  | { kind: "region"; codes: string[] }
  | { kind: "france" };

export type ParsedQuery = {
  categories: string[];
  location: ParsedLocation;
  filters: Partial<ResultFilters>;
  understood: string[];
  clarification: string | null;
};

const fold = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’`]/g, "'")
    .replace(/-/g, " ")
    .replace(/[^a-z0-9' ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const wordRe = (w: string) => new RegExp(`(^|[^a-z0-9])${escapeRe(w)}(s|x|es)?(?=$|[^a-z0-9])`);

/** Mots-clés de secteurs triés du plus long au plus court (« salon de the » avant « the »). */
const CATEGORY_TERMS = CATEGORIES.flatMap((c) => {
  const label = fold(c.label);
  const singular = label.replace(/s\b/g, "");
  return [label, singular, ...c.keywords.map(fold)].filter((t) => t.length >= 3).map((t) => ({ term: t, slug: c.slug }));
}).sort((a, b) => b.term.length - a.term.length);

const REGION_TERMS = REGIONS.map((r) => ({ term: fold(r.name), code: r.code })).sort((a, b) => b.term.length - a.term.length);
const DEPT_TERMS = DEPARTMENTS.map((d) => ({ term: fold(d.name), code: d.code })).sort((a, b) => b.term.length - a.term.length);

/** Mots qui terminent un nom de ville saisi après « à ». */
const CITY_STOP = new Set(["sans", "avec", "qui", "dans", "ayant", "et", "ou", "pas", "non", "n'ont", "n'a", "sur", "autour", "pres", "rayon", "de", "du", "en"]);

export function parseSearchText(input: string): ParsedQuery {
  let text = ` ${fold(input)} `;
  const understood: string[] = [];
  const filters: Partial<ResultFilters> = {};
  const consume = (re: RegExp) => {
    text = text.replace(re, " ");
  };

  // ─── Filtres commerciaux ────────────────────────────────────────────────
  if (/\b(sans|pas de|aucun|n'ont pas de|n'a pas de|n ont pas de) (site|site internet|site web)\b/.test(text)) {
    filters.website = "without";
    understood.push("Sans site internet identifié");
    consume(/\b(sans|pas de|aucun|n'ont pas de|n'a pas de|n ont pas de) (site internet|site web|site)\b/g);
  } else if (/\b(avec|ayant|qui ont) (un )?(site|site internet|site web)\b/.test(text)) {
    filters.website = "with";
    understood.push("Avec site internet");
    consume(/\b(avec|ayant|qui ont) (un )?(site internet|site web|site)\b/g);
  }
  if (/\b(pas|non) (adaptes?|responsives?|optimises?) (au |aux |pour (le |les )?)?(mobiles?|smartphones?)\b|\bnon responsive\b|\bpas responsive\b/.test(text)) {
    filters.notMobileFriendly = true;
    understood.push("Site non adapté au mobile");
    consume(/\b(pas|non) (adaptes?|responsives?|optimises?) (au |aux |pour (le |les )?)?(mobiles?|smartphones?)\b|\bnon responsive\b|\bpas responsive\b/g);
  }
  if (/\b(sans|pas de|aucun) (reseaux? sociaux|instagram|facebook)\b/.test(text)) {
    filters.social = "without";
    understood.push("Sans réseau social trouvé");
    consume(/\b(sans|pas de|aucun) (reseaux? sociaux|instagram|facebook)\b/g);
  } else if (/\b(avec|ayant) (des )?(reseaux? sociaux|instagram|facebook)\b/.test(text)) {
    filters.social = "with";
    understood.push("Avec réseaux sociaux");
    consume(/\b(avec|ayant) (des )?(reseaux? sociaux|instagram|facebook)\b/g);
  }
  if (/\b(avec|ayant) (un )?(telephone|numero|tel)\b/.test(text)) {
    filters.phone = true;
    understood.push("Avec téléphone");
    consume(/\b(avec|ayant) (un )?(telephone|numero|tel)\b/g);
  }
  if (/\b(avec|ayant) (un )?(e ?mail|mail|adresse mail|courriel)\b/.test(text)) {
    filters.email = true;
    understood.push("Avec e-mail");
    consume(/\b(avec|ayant) (un )?(e ?mail|mail|adresse mail|courriel)\b/g);
  }

  // Secteurs en plusieurs mots d'abord (« pizza à emporter », « bar à vin ») pour ne pas les confondre avec un lieu.
  const categories: string[] = [];
  const matchCategories = (multiWord: boolean) => {
    for (const { term, slug } of CATEGORY_TERMS) {
      if (term.includes(" ") !== multiWord) continue;
      if (wordRe(term).test(text)) {
        if (!categories.includes(slug)) categories.push(slug);
        text = text.replace(wordRe(term), " ");
      }
    }
  };
  matchCategories(true);

  // ─── Localisation ───────────────────────────────────────────────────────
  let location: ParsedLocation = { kind: "none" };
  const radius = text.match(/\b(\d{1,3}) ?km\b/);
  const radiusKm = radius ? Number(radius[1]) : undefined;
  if (radius) {
    // « 20 km de Nantes », « 20 km autour de Nantes » → « autour de Nantes » (le lieu est lu plus bas).
    text = text.replace(/\b(dans un )?(rayon (de )?)?\d{1,3} ?km (de |d'|autour de |autour d'|aux alentours de |aux alentours d')/g, " autour de ");
    consume(/\b(dans un )?(rayon (de )?)?\d{1,3} ?km\b/g);
  }

  if (/\b(toute la france|france entiere|partout en france|en france|national(e)?)\b/.test(text)) {
    location = { kind: "france" };
    understood.push("France entière");
    consume(/\b(toute la france|france entiere|partout en france|en france|nationale?)\b/g);
  }
  const postal = [...text.matchAll(/\b(\d{5})\b/g)].map((m) => m[1]!);
  if (location.kind === "none" && postal.length) {
    location = { kind: "postal_code", codes: [...new Set(postal)] };
    understood.push(`Code postal ${postal.join(", ")}`);
    consume(/\b\d{5}\b/g);
  }
  if (location.kind === "none") {
    const regions = REGION_TERMS.filter((r) => wordRe(r.term).test(text));
    if (regions.length) {
      location = { kind: "region", codes: [...new Set(regions.map((r) => r.code))] };
      understood.push(`Région : ${regions.map((r) => REGIONS.find((x) => x.code === r.code)!.name).join(", ")}`);
      for (const r of regions) consume(new RegExp(`\\b(en |dans la |dans le |region )?${escapeRe(r.term)}\\b`, "g"));
    }
  }
  if (location.kind === "none") {
    const codes = new Set<string>();
    for (const m of text.matchAll(/\b(?:dans le|departement|dep|dpt|le) (\d{2}|2a|2b|97[1-6])\b/g)) codes.add(m[1]!.toUpperCase());
    for (const m of text.matchAll(/\((\d{2}|2a|2b|97[1-6])\)/g)) codes.add(m[1]!.toUpperCase());
    // Un nom de département n'est retenu qu'après une préposition explicite (« dans le Rhône », « en Gironde »).
    for (const d of DEPT_TERMS) {
      if (new RegExp(`\\b(dans le|dans la|dans l'|dans les|en|departement (du |de la |de l'|des |de )?)\\s?${escapeRe(d.term)}\\b`).test(text)) codes.add(d.code);
    }
    const valid = [...codes].filter((c) => DEPARTMENTS.some((d) => d.code === c));
    if (valid.length) {
      location = { kind: "department", codes: valid };
      understood.push(`Département : ${valid.map((c) => `${DEPARTMENTS.find((d) => d.code === c)!.name} (${c})`).join(", ")}`);
      consume(/\b(dans le|departement|dep|dpt|le) (\d{2}|2a|2b|97[1-6])\b|\((\d{2}|2a|2b|97[1-6])\)/g);
      for (const c of valid) {
        const term = DEPT_TERMS.find((d) => d.code === c)!.term;
        consume(new RegExp(`\\b(dans le|dans la|dans l'|dans les|en|departement (du |de la |de l'|des |de )?)\\s?${escapeRe(term)}\\b`, "g"));
      }
    }
  }
  if (location.kind === "none") {
    const m = text.match(/\b(?:a|au|sur|autour de|autour d'|pres de|pres d'|vers|de la ville de) ((?:[a-z']+ ?){1,4})/);
    if (m) {
      const words: string[] = [];
      for (const w of m[1]!.trim().split(" ")) {
        if (CITY_STOP.has(w) && words.length) break;
        if (CITY_STOP.has(w)) continue;
        words.push(w);
      }
      const name = words.join(" ").trim();
      if (name.length >= 2) {
        location = { kind: "city", names: [name], radiusKm };
        understood.push(`Ville : « ${name} »${radiusKm ? ` (rayon ${radiusKm} km)` : ""} — à confirmer`);
        consume(new RegExp(`\\b(a|au|sur|autour de|autour d'|pres de|pres d'|vers|de la ville de) ${escapeRe(name)}\\b`));
      }
    }
  }

  // ─── Secteurs ───────────────────────────────────────────────────────────
  matchCategories(false);
  if (categories.length) understood.push(`Secteurs : ${categories.map((s) => CATEGORIES.find((c) => c.slug === s)!.label).join(", ")}`);

  let clarification: string | null = null;
  if (!categories.length && location.kind === "none") clarification = "Je n'ai identifié ni secteur ni zone. Précisez par exemple : « coiffeurs à Nantes sans site internet ».";
  else if (!categories.length) clarification = "Quel type d'entreprise recherchez-vous ? (ex. restaurants, garages, plombiers)";
  else if (location.kind === "none") clarification = "Dans quelle zone ? Indiquez une ville, un code postal, un département ou « France entière ».";
  else if (radiusKm && location.kind !== "city") clarification = `Le rayon de ${radiusKm} km nécessite une ville ou une adresse de départ.`;

  return { categories, location, filters, understood, clarification };
}
