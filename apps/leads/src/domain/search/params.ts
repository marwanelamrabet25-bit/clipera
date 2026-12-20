/** Paramètres d'une recherche de prospects (validés côté serveur, enregistrés tels quels). */
import { z } from "zod";
import { getCategory } from "@/domain/categories/catalog";
import { getDepartment, getRegion } from "@/domain/geo/france";

const lat = z.number().min(-90).max(90);
const lon = z.number().min(-180).max(180);

export const CommuneRef = z.object({
  code: z.string().regex(/^[0-9][0-9AB][0-9]{3}$/),
  name: z.string().min(1).max(120),
  postalCodes: z.array(z.string().regex(/^[0-9]{5}$/)).max(60).default([]),
  lat: lat.optional(),
  lon: lon.optional(),
  departmentCode: z.string().optional(),
});
export type CommuneRef = z.infer<typeof CommuneRef>;

export const SearchArea = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("city"), communes: z.array(CommuneRef).min(1).max(20) }),
  z.object({
    mode: z.literal("postal_code"),
    postalCodes: z.array(z.string().regex(/^[0-9]{5}$/)).min(1).max(20),
    /** Communes desservies (résolues à la création, nécessaires pour OpenStreetMap). */
    communes: z.array(CommuneRef).max(80).default([]),
  }),
  z.object({
    mode: z.literal("department"),
    departments: z.array(z.string()).min(1).max(15).refine((a) => a.every((c) => getDepartment(c)), "Département inconnu"),
  }),
  z.object({
    mode: z.literal("region"),
    regions: z.array(z.string()).min(1).max(4).refine((a) => a.every((c) => getRegion(c)), "Région inconnue"),
  }),
  z.object({
    mode: z.literal("radius"),
    center: z.object({ lat, lon, label: z.string().min(1).max(200) }),
    radiusKm: z.number().min(1).max(100),
  }),
  z.object({
    mode: z.literal("address"),
    address: z.object({ lat, lon, label: z.string().min(1).max(200), citycode: z.string().optional() }),
    radiusKm: z.number().min(0.5).max(50),
  }),
  z.object({
    mode: z.literal("polygon"),
    polygon: z.array(z.tuple([lat, lon])).min(3).max(200),
    label: z.string().max(120).default("Zone dessinée"),
  }),
  z.object({ mode: z.literal("france"), includeOverseas: z.boolean().default(false) }),
]);
export type SearchArea = z.infer<typeof SearchArea>;

export const ResultFilters = z.object({
  website: z.enum(["any", "with", "without"]).default("any"),
  phone: z.boolean().default(false),
  email: z.boolean().default(false),
  social: z.enum(["any", "with", "without"]).default("any"),
  notMobileFriendly: z.boolean().default(false),
  limitedPresence: z.boolean().default(false),
  potential: z.array(z.enum(["site_creation", "redesign", "social"])).default([]),
  minScore: z.number().int().min(0).max(100).default(0),
  hideDoNotContact: z.boolean().default(true),
});
export type ResultFilters = z.infer<typeof ResultFilters>;

export const ProviderId = z.enum(["sirene", "osm"]);
export type ProviderId = z.infer<typeof ProviderId>;

export const SearchParams = z
  .object({
    area: SearchArea,
    categories: z.array(z.string()).max(40).default([]),
    excludedCategories: z.array(z.string()).max(40).default([]),
    allActivities: z.boolean().default(false),
    keyword: z
      .string()
      .trim()
      .max(60)
      .regex(/^[\p{L}\p{N} '’&.-]*$/u, "Caractères non autorisés")
      .optional()
      .transform((s) => (s ? s : undefined)),
    providers: z.array(ProviderId).min(1).default(["sirene", "osm"]),
    onlyActive: z.boolean().default(true),
    enrichWebsites: z.boolean().default(true),
    enrichLimit: z.number().int().min(0).max(150).default(40),
    maxResults: z.number().int().min(25).max(20000).default(1500),
    forceRefresh: z.boolean().default(false),
    filters: ResultFilters.default(ResultFilters.parse({})),
  })
  .superRefine((p, ctx) => {
    for (const s of [...p.categories, ...p.excludedCategories]) {
      if (!getCategory(s)) ctx.addIssue({ code: "custom", message: `Secteur inconnu : ${s}`, path: ["categories"] });
    }
    // Un mot-clé de 9 ou 14 chiffres déclenche une recherche directe SIREN/SIRET qui ignore tous les filtres.
    if (p.keyword && /^\d[\d ]*$/.test(p.keyword) && [9, 14].includes(p.keyword.replace(/\s/g, "").length)) {
      ctx.addIssue({ code: "custom", message: "Pour un SIREN ou un SIRET, utilisez la recherche par identifiant.", path: ["keyword"] });
    }
    if (!p.allActivities && p.categories.length === 0 && !p.keyword) {
      ctx.addIssue({ code: "custom", message: "Choisissez au moins un secteur, un mot-clé ou « Tous les commerces & artisans locaux ».", path: ["categories"] });
    }
    // « Toutes les activités » sur un territoire étendu produirait des centaines de milliers de résultats.
    const wide = ["department", "region", "france"].includes(p.area.mode) || (p.area.mode === "radius" && p.area.radiusKm > 15);
    if (p.allActivities && wide && !p.keyword) {
      ctx.addIssue({
        code: "custom",
        message: "« Tous les commerces & artisans locaux » est limité aux villes, codes postaux et rayons de 15 km maximum. Choisissez des secteurs pour un territoire plus large.",
        path: ["allActivities"],
      });
    }
  });
export type SearchParams = z.infer<typeof SearchParams>;

export function areaLabel(area: SearchArea): string {
  switch (area.mode) {
    case "city":
      return area.communes.map((c) => c.name).join(", ");
    case "postal_code":
      return area.postalCodes.join(", ");
    case "department":
      return area.departments.map((c) => `${getDepartment(c)?.name ?? c} (${c})`).join(", ");
    case "region":
      return area.regions.map((c) => getRegion(c)?.name ?? c).join(", ");
    case "radius":
      return `${area.radiusKm} km autour de ${area.center.label}`;
    case "address":
      return `${area.radiusKm} km autour de ${area.address.label}`;
    case "polygon":
      return area.label;
    case "france":
      return area.includeOverseas ? "France entière (avec outre-mer)" : "France métropolitaine";
  }
}

export function searchName(p: SearchParams): string {
  const cats = p.allActivities
    ? "Commerces & artisans locaux"
    : p.categories
        .map((s) => getCategory(s)?.label ?? s)
        .slice(0, 3)
        .join(", ") + (p.categories.length > 3 ? ` +${p.categories.length - 3}` : "");
  const kw = p.keyword ? ` « ${p.keyword} »` : "";
  return `${cats || "Recherche"}${kw} — ${areaLabel(p.area)}`;
}
