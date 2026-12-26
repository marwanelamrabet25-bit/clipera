import { eur, m2, norm, num, phoneFr } from "./format.ts";
import { PROPERTY_TYPE } from "./constants.ts";
/** Textes commerciaux construits uniquement à partir des champs renseignés de la fiche. Ce qui manque est signalé, jamais inventé. */
export type ListingProperty = { title: string | null; type: string; reference: string; city: string; postal_code: string | null; price: number | null; surface: number | null; land_surface: number | null; rooms: number | null; bedrooms: number | null; bathrooms: number | null; floor: number | null; year_built: number | null; heating: string | null; dpe: string | null; ges: string | null; features: string[]; description: string | null };
export type ListingFees = { fee_payer: string | null; fee_percent: number | null; fee_amount: number | null } | null;
export type Agency = { agent: string; phone: string | null; agency: string };
export type ListingKind = "annonce" | "email" | "facebook" | "instagram";
const FEM = ["maison"]; const kindName = (t: string) => (t === "autre" ? "Bien" : t === "parking" ? "Stationnement" : ((PROPERTY_TYPE as Record<string, string>)[t] ?? "Bien"));
const and = (l: string[]) => (l.length < 2 ? (l[0] ?? "") : `${l.slice(0, -1).join(", ")} et ${l.at(-1)}`); const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s); const built = (p: ListingProperty) => ["maison", "appartement", "immeuble", "local_commercial"].includes(p.type);

export function listingTitle(p: ListingProperty) { return [`${kindName(p.type)}${p.rooms && built(p) ? ` ${p.rooms} pièces` : ""}`, p.surface && m2(p.surface), p.features[0]].filter(Boolean).join(", ") + ` à ${p.city}`; }
function intro(p: ListingProperty) {
  const f = FEM.includes(p.type); const bits = [p.surface && `de ${m2(p.surface)}`, p.rooms && built(p) && `comprenant ${num(p.rooms)} pièce${p.rooms > 1 ? "s" : ""}${p.bedrooms ? ` dont ${num(p.bedrooms)} chambre${p.bedrooms > 1 ? "s" : ""}` : ""}`].filter(Boolean).join(" ");
  return `À ${p.city}, ${f ? "cette" : p.type === "appartement" || p.type === "immeuble" || p.type === "autre" ? (p.type === "autre" ? "ce" : "cet") : "ce"} ${kindName(p.type).toLowerCase()}${bits ? ` ${bits}` : ""} est ${f ? "proposée" : "proposé"} à la vente${p.price ? ` au prix de ${eur(p.price)}` : ""}.`;
}
function details(p: ListingProperty) {
  return [p.features.length > 0 && `Les atouts : ${and(p.features)}.`, p.land_surface && `${p.type === "terrain" ? "Surface de la parcelle" : "Terrain"} : ${m2(p.land_surface)}.`, p.bathrooms && `Salles d’eau ou de bains : ${num(p.bathrooms)}.`, p.floor != null && p.type === "appartement" && `Étage : ${p.floor === 0 ? "rez-de-chaussée" : p.floor}.`, p.year_built && `Année de construction : ${p.year_built}.`, p.heating && `Chauffage : ${p.heating.toLowerCase()}.`].filter(Boolean) as string[];
}
export function legal(p: ListingProperty, fees: ListingFees) {
  const out: string[] = []; if (p.price) { const pct = fees?.fee_percent ? `${fees.fee_percent.toLocaleString("fr-FR")} % TTC` : fees?.fee_amount && fees.fee_amount < p.price ? `${((fees.fee_amount / (p.price - fees.fee_amount)) * 100).toLocaleString("fr-FR", { maximumFractionDigits: 2 })} % TTC` : null;
    if (fees?.fee_payer === "acquereur") out.push(`Prix : ${eur(p.price)}, honoraires inclus${pct ? ` (${pct} du prix hors honoraires)` : ""}, à la charge de l’acquéreur.${fees.fee_amount && fees.fee_amount < p.price ? ` Prix hors honoraires : ${eur(p.price - fees.fee_amount)}.` : ""}`); else if (fees?.fee_payer === "vendeur") out.push(`Prix : ${eur(p.price)}. Honoraires à la charge du vendeur.`); else out.push(`Prix : ${eur(p.price)}.`); }
  if (built(p) && p.dpe && p.dpe !== "NC") out.push(`Classe énergie : ${p.dpe}${p.ges && p.ges !== "NC" ? `. Classe climat : ${p.ges}` : ""}.`); return out;
}
export function draftListing(kind: ListingKind, p: ListingProperty, a: Agency, fees: ListingFees): { title: string; body: string } {
  const title = listingTitle(p); const body = p.description?.trim(); const sign = `${a.agent}${a.agency && a.agency !== a.agent ? `, ${a.agency}` : ""}${a.phone ? `, ${phoneFr(a.phone)}` : ""}`; const j = (l: (string | false | null | undefined)[]) => l.filter(Boolean).join("\n\n");
  if (kind === "annonce") return { title, body: j([intro(p), body, details(p).join("\n"), legal(p, fees).join("\n"), `Référence ${p.reference}. Renseignements et visites : ${sign}.`]) };
  if (kind === "email") return { title: `${title}${p.price ? `, ${eur(p.price)}` : ""}`, body: j(["Bonjour,", `Je vous présente un bien susceptible de correspondre à votre recherche. ${intro(p)}`, body, details(p).join("\n"), legal(p, fees).slice(1).join("\n"), "Souhaitez-vous le visiter ? Indiquez-moi vos disponibilités et je m’occupe du rendez-vous.", `Cordialement,\n${sign}`]) };
  const facts = [p.surface && m2(p.surface), p.rooms && built(p) && `${p.rooms} pièces`, p.bedrooms && `${p.bedrooms} chambres`, p.land_surface && `terrain de ${m2(p.land_surface)}`].filter(Boolean).join(" · "); const law = legal(p, fees).join("\n");
  if (kind === "facebook") return { title, body: j([`À vendre à ${p.city}`, cap(facts), p.features.length > 0 && `${cap(and(p.features))}.`, body && firstSentences(body, 2), law, `Une question, une visite ? ${sign}`]) };
  const tag = (s: string) => `#${norm(s).replace(/[^a-z0-9]+/g, "")}`; return { title, body: j([`${kindName(p.type)} à vendre, ${p.city}`, cap(facts), p.features.length > 0 && cap(p.features.join(" · ")), law, `Renseignements : ${sign}`, [tag(p.city), "#immobilier", "#avendre", tag(kindName(p.type))].join(" ")]) };
}
const firstSentences = (t: string, n: number) => t.split(/(?<=[.!?])\s+/).slice(0, n).join(" ");

/** Équipements ou qualités cités dans un texte mais absents de la fiche : à vérifier avant publication. */
const CLAIMS: [string, RegExp][] = [["piscine", /piscine/], ["garage", /garage/], ["terrasse", /terrasse/], ["balcon", /balcon/], ["jardin", /jardin/], ["cave", /\bcaves?\b/], ["ascenseur", /ascenseur/], ["cheminée", /cheminee/], ["parking", /parking|stationnement/], ["plain-pied", /plain[- ]pied/], ["vue dégagée", /\bvue\b/], ["cuisine équipée", /cuisine (equipee|amenagee)/], ["climatisation", /climatis/], ["véranda", /veranda/], ["dépendance", /dependance/], ["interphone", /interphone|visiophone/], ["fibre", /\bfibre\b/], ["proximité", /(proche|a proximite|a deux pas|minutes? (a pied )?d)/], ["travaux récents", /(renove|refait|neuf|neuve)/]];
export function unverified(text: string, p: ListingProperty): string[] {
  const t = norm(text), known = norm([...p.features, p.description ?? "", p.title ?? "", kindName(p.type)].join(" ")); const out = CLAIMS.filter(([, r]) => r.test(t) && !r.test(known)).map(([n]) => n);
  const have = [p.price, p.surface, p.land_surface].filter((x): x is number => x != null); for (const [, raw, unit] of t.replace(/[\u202f\u00a0]/g, " ").matchAll(/(\d[\d ]*(?:,\d+)?) ?(€|m²|m2)/g)) { const v = Number(raw.replace(/ /g, "").replace(",", ".")); if (v && !have.some((h) => Math.abs(h - v) < 0.51) && !known.includes(raw.trim())) out.push(`${raw.trim()} ${unit === "€" ? "€" : "m²"}`); } return [...new Set(out)];
}
export function missingFacts(p: ListingProperty): string[] { return [!p.price && "le prix", !p.surface && p.type !== "terrain" && "la surface", !p.land_surface && p.type === "terrain" && "la surface de la parcelle", built(p) && !p.rooms && "le nombre de pièces", built(p) && (!p.dpe || p.dpe === "NC") && "le DPE (obligatoire dans une annonce, sauf exception)", built(p) && (!p.ges || p.ges === "NC") && "la classe climat (GES)"].filter(Boolean) as string[]; }
