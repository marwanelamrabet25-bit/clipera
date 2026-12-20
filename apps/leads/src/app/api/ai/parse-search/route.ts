import { z } from "zod";
import { getCategory } from "@/domain/categories/catalog";
import { getDepartment, getRegion } from "@/domain/geo/france";
import type { SearchArea } from "@/domain/search/params";
import { parseSearchText, type ParsedLocation } from "@/domain/search/nl";
import { readJson, route } from "@/server/api";
import { SearchDraftOutput, searchPrompt, searchSystemPrompt } from "@/server/ai/prompts";
import { aiStatus, generateStructured } from "@/server/ai/provider";
import { runAi } from "@/server/ai/run";
import { searchCommunes, type CommuneSuggestion } from "@/server/providers/geo";

export const maxDuration = 60;

const Body = z.object({ text: z.string().trim().min(3, "Décrivez votre recherche.").max(500), engine: z.enum(["auto", "ai", "rules"]).default("auto") });

const fold = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

type Draft = {
  engine: "ai" | "rules";
  categories: string[];
  excludedCategories: string[];
  keyword: string | null;
  area: SearchArea | null;
  filters: Record<string, unknown>;
  understood: string[];
  unsupported: string[];
  clarification: string | null;
  /** Villes à préciser (homonymes ou non reconnues) : l'utilisateur choisit. */
  cityChoices: { query: string; options: CommuneSuggestion[] }[];
};

/**
 * Recherche en langage naturel → BROUILLON de paramètres.
 * Rien n'est lancé ici : l'interface affiche ce qui a été compris, les points non pris en charge et
 * une éventuelle question ; l'utilisateur valide avant d'exécuter.
 */
export const POST = route(async (req) => {
  const body = await readJson(req, Body);
  const useAi = body.engine === "ai" || (body.engine === "auto" && aiStatus().configured);

  let location: ParsedLocation;
  const draft: Draft = { engine: useAi ? "ai" : "rules", categories: [], excludedCategories: [], keyword: null, area: null, filters: {}, understood: [], unsupported: [], clarification: null, cityChoices: [] };

  if (useAi) {
    const r = await runAi(() => generateStructured(SearchDraftOutput, { system: searchSystemPrompt(), prompt: searchPrompt(body.text), maxTokens: 4000 }));
    const o = r.output;
    const unknownSlugs = [...o.categories, ...o.excludedCategories].filter((s) => !getCategory(s));
    draft.categories = o.categories.filter((s) => getCategory(s));
    draft.excludedCategories = o.excludedCategories.filter((s) => getCategory(s));
    draft.keyword = o.keyword && /^[\p{L}\p{N} '’&.-]{2,60}$/u.test(o.keyword) && !/^\d[\d ]*$/.test(o.keyword) ? o.keyword : null;
    draft.filters = { ...o.filters };
    draft.understood = o.understood.slice(0, 10);
    draft.unsupported = [...o.unsupported, ...unknownSlugs.map((s) => `Secteur non reconnu : ${s}`)].slice(0, 10);
    draft.clarification = o.clarification;
    const v = o.location.values;
    location =
      o.location.kind === "city"
        ? { kind: "city", names: v, radiusKm: o.location.radiusKm ?? undefined }
        : o.location.kind === "postal_code"
          ? { kind: "postal_code", codes: v.filter((c) => /^\d{5}$/.test(c)) }
          : o.location.kind === "department"
            ? { kind: "department", codes: v.map((c) => c.toUpperCase()).filter((c) => getDepartment(c)) }
            : o.location.kind === "region"
              ? { kind: "region", codes: v.filter((c) => getRegion(c)) }
              : o.location.kind === "france"
                ? { kind: "france" }
                : { kind: "none" };
  } else {
    const p = parseSearchText(body.text);
    draft.categories = p.categories;
    draft.filters = p.filters;
    draft.understood = p.understood;
    draft.clarification = p.clarification;
    location = p.location;
  }

  // ─── Résolution et vérification de la zone (jamais devinée) ─────────────
  switch (location.kind) {
    case "department":
      if (location.codes.length) draft.area = { mode: "department", departments: location.codes.slice(0, 15) };
      break;
    case "region":
      if (location.codes.length) draft.area = { mode: "region", regions: location.codes.slice(0, 4) };
      break;
    case "postal_code":
      if (location.codes.length) draft.area = { mode: "postal_code", postalCodes: location.codes.slice(0, 20), communes: [] };
      break;
    case "france":
      draft.area = { mode: "france", includeOverseas: false };
      break;
    case "city": {
      const resolved: CommuneSuggestion[] = [];
      for (const name of location.names.slice(0, 5)) {
        try {
          const options = await searchCommunes(name, 6);
          const exact = options.filter((c) => fold(c.name) === fold(name));
          if (exact.length === 1) resolved.push(exact[0]!);
          else draft.cityChoices.push({ query: name, options: (exact.length ? exact : options).slice(0, 6) });
        } catch {
          draft.cityChoices.push({ query: name, options: [] });
        }
      }
      if (draft.cityChoices.length) {
        const unavailable = draft.cityChoices.some((c) => c.options.length === 0);
        draft.clarification ??= unavailable
          ? `Impossible de vérifier « ${draft.cityChoices.map((c) => c.query).join(", ")} » dans le référentiel des communes : choisissez la ville dans le champ « Ville ».`
          : `Plusieurs communes correspondent à « ${draft.cityChoices.map((c) => c.query).join(", ")} » : choisissez la bonne.`;
      }
      if (resolved.length && !draft.cityChoices.length) {
        const r = location.radiusKm;
        const first = resolved[0]!;
        if (r && first.lat != null && first.lon != null) {
          draft.area = { mode: "radius", center: { lat: first.lat, lon: first.lon, label: first.name }, radiusKm: Math.min(100, Math.max(1, r)) };
        } else {
          draft.area = { mode: "city", communes: resolved.map((c) => ({ code: c.code, name: c.name, postalCodes: c.postalCodes, lat: c.lat, lon: c.lon, departmentCode: c.departmentCode })) };
        }
      }
      break;
    }
    case "none":
      break;
  }
  if (!draft.area && !draft.clarification) draft.clarification = "Dans quelle zone ? Indiquez une ville, un code postal, un département ou « France entière ».";
  if (!draft.categories.length && !draft.keyword && !draft.clarification) draft.clarification = "Quel type d'entreprise recherchez-vous ?";
  return { draft };
});
