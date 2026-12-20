/**
 * Transformation d'une réponse de l'API Recherche d'entreprises en enregistrements normalisés.
 * Pur et testable : aucun appel réseau ici.
 */
import { categoryForNaf, nafLabel } from "@/domain/categories/catalog";
import { offTargetReason } from "@/domain/categories/target";
import type { NormalizedRecord } from "@/domain/companies/types";
import { departmentFromCityCode, regionOfDepartment } from "@/domain/geo/france";
import { smartTitleCase } from "@/domain/normalize/text";
import { applyResultFilter } from "@/domain/search/filter";
import type { SireneTaskParams } from "@/domain/search/plan";

export type SireneEtablissement = {
  siret?: string;
  adresse?: string | null;
  code_postal?: string | null;
  commune?: string | null;
  libelle_commune?: string | null;
  region?: string | null;
  departement?: string | null;
  latitude?: string | number | null;
  longitude?: string | number | null;
  activite_principale?: string | null;
  etat_administratif?: string | null;
  liste_enseignes?: string[] | null;
  nom_commercial?: string | null;
  est_siege?: boolean | null;
  date_creation?: string | null;
  tranche_effectif_salarie?: string | null;
  statut_diffusion_etablissement?: string | null;
};

export type SireneResult = {
  siren?: string;
  nom_complet?: string | null;
  nom_raison_sociale?: string | null;
  sigle?: string | null;
  activite_principale?: string | null;
  nature_juridique?: string | null;
  tranche_effectif_salarie?: string | null;
  etat_administratif?: string | null;
  statut_diffusion?: string | null;
  opposition_diffusion_commerciale?: boolean | null;
  siege?: SireneEtablissement | null;
  matching_etablissements?: SireneEtablissement[] | null;
  complements?: { est_entrepreneur_individuel?: boolean | null } | null;
};

export type SireneMapOutcome = {
  records: NormalizedRecord[];
  /** Établissements écartés, par motif (affichés dans le détail de la recherche). */
  excluded: { opposition: number; restricted: number; closed: number; outside: number; keyword: number; invalid: number; offTarget: number };
};

const num = (v: string | number | null | undefined): number | undefined => {
  if (v == null || v === "") return undefined;
  const n = typeof v === "number" ? v : Number.parseFloat(v);
  return Number.isFinite(n) ? n : undefined;
};

/** Retire « 75002 PARIS » en fin d'adresse : le code postal et la ville sont stockés à part. */
export function stripPostalTail(address: string, postalCode?: string | null): string {
  let a = address.trim().replace(/\s+/g, " ");
  if (postalCode) {
    const i = a.lastIndexOf(postalCode);
    if (i > 0) a = a.slice(0, i).trim();
  }
  return a.replace(/[,\s]+$/, "");
}

/** Nom d'affichage : enseigne ou nom commercial s'ils existent, sinon dénomination. Sigle retiré. */
function displayName(r: SireneResult, e: SireneEtablissement): { name: string; legal?: string; brand?: string } {
  const legalRaw = (r.nom_raison_sociale || r.nom_complet || "").trim();
  const legal = legalRaw ? smartTitleCase(legalRaw.replace(/\s*\([^)]*\)\s*$/, "")) : undefined;
  const brandRaw = (e.liste_enseignes?.find((s) => s && s.trim()) || e.nom_commercial || "").trim();
  const brand = brandRaw ? smartTitleCase(brandRaw) : undefined;
  const name = brand || legal || "Entreprise sans nom";
  return { name, legal, brand };
}

function siegeInQueryArea(e: SireneEtablissement, params: SireneTaskParams): boolean {
  const q = params.query;
  const list = (k: string) => (q[k] ? q[k]!.split(",") : null);
  const postal = list("code_postal");
  const communes = list("code_commune");
  const depts = list("departement");
  if (postal && !(e.code_postal && postal.includes(e.code_postal))) return false;
  if (communes && !(e.commune && communes.includes(e.commune))) return false;
  if (depts) {
    const d = e.departement || departmentFromCityCode(e.commune);
    if (!d || !depts.includes(d)) return false;
  }
  // near_point : le filtre de rayon ou de polygone est appliqué ensuite sur les coordonnées.
  return true;
}

export function mapSireneResult(results: readonly SireneResult[], params: SireneTaskParams, fetchedAt: string): SireneMapOutcome {
  const excluded = { opposition: 0, restricted: 0, closed: 0, outside: 0, keyword: 0, invalid: 0, offTarget: 0 };
  const records: NormalizedRecord[] = [];
  const seen = new Set<string>();

  for (const r of results) {
    // Les établissements situés dans la zone demandée ; le siège seulement s'il y est lui-même.
    const etabs = r.matching_etablissements?.length
      ? r.matching_etablissements
      : r.siege && siegeInQueryArea(r.siege, params)
        ? [r.siege]
        : [];
    if (r.opposition_diffusion_commerciale === true) {
      excluded.opposition += Math.max(1, etabs.length);
      continue;
    }
    if (r.statut_diffusion && r.statut_diffusion !== "O") {
      excluded.restricted += Math.max(1, etabs.length);
      continue;
    }
    // Administrations, associations, SCI… ne sont jamais des prospects, quels que soient les secteurs demandés.
    if (offTargetReason(null, r.nature_juridique, params.categories)) {
      excluded.offTarget += Math.max(1, etabs.length);
      continue;
    }
    for (const e of etabs) {
      if (!e.siret || !/^\d{14}$/.test(e.siret)) {
        excluded.invalid++;
        continue;
      }
      if (seen.has(e.siret)) continue;
      if (e.statut_diffusion_etablissement && e.statut_diffusion_etablissement !== "O") {
        excluded.restricted++;
        continue;
      }
      const closed = e.etat_administratif === "F" || (r.etat_administratif === "C" && e.etat_administratif !== "A");
      if (params.onlyActive && closed) {
        excluded.closed++;
        continue;
      }
      seen.add(e.siret);

      const naf = e.activite_principale || r.activite_principale || undefined;
      const nafCode = naf && /^\d{2}\.\d{2}[A-Z]$/.test(naf) ? naf : undefined;
      if (offTargetReason(nafCode, null, params.categories)) {
        excluded.offTarget++;
        continue;
      }
      const cat = categoryForNaf(nafCode, params.categories);
      const cityCode = e.commune && /^[0-9][0-9AB][0-9]{3}$/.test(e.commune) ? e.commune : undefined;
      const dept = e.departement || departmentFromCityCode(cityCode) || undefined;
      const { name, legal, brand } = displayName(r, e);
      const postal = e.code_postal && /^\d{5}$/.test(e.code_postal) ? e.code_postal : undefined;

      const rec: NormalizedRecord = {
        provider: "sirene",
        externalId: e.siret,
        sourceUrl: `https://annuaire-entreprises.data.gouv.fr/etablissement/${e.siret}`,
        fetchedAt,
        siret: e.siret,
        siren: r.siren && /^\d{9}$/.test(r.siren) ? r.siren : e.siret.slice(0, 9),
        name,
        legalName: legal,
        brandName: brand,
        nafCode,
        nafLabel: nafLabel(nafCode) ?? undefined,
        categorySlug: cat?.slug,
        categoryLabel: cat?.label,
        addressLine: e.adresse ? smartTitleCase(stripPostalTail(e.adresse, postal)) : undefined,
        postalCode: postal,
        city: e.libelle_commune ? smartTitleCase(e.libelle_commune) : undefined,
        cityCode,
        departmentCode: dept,
        regionCode: e.region || regionOfDepartment(dept) || undefined,
        lat: num(e.latitude),
        lon: num(e.longitude),
        adminStatus: closed ? "closed" : e.etat_administratif === "A" ? "active" : "unknown",
        creationDate: e.date_creation && /^\d{4}-\d{2}-\d{2}$/.test(e.date_creation) ? e.date_creation : undefined,
        isHeadquarters: e.est_siege ?? undefined,
        employeeRange: e.tranche_effectif_salarie || r.tranche_effectif_salarie || undefined,
        legalFormCode: r.nature_juridique || undefined,
        isSoleTrader: r.complements?.est_entrepreneur_individuel ?? undefined,
        commercialOpposition: false,
        phones: [],
        emails: [],
        socials: [],
        payload: {
          siren: r.siren,
          siret: e.siret,
          activite_principale: naf,
          etat_administratif: e.etat_administratif,
          etat_unite_legale: r.etat_administratif,
          nature_juridique: r.nature_juridique,
          tranche_effectif_salarie: e.tranche_effectif_salarie ?? r.tranche_effectif_salarie,
          est_siege: e.est_siege,
          liste_enseignes: e.liste_enseignes ?? [],
        },
      };

      const verdict = applyResultFilter(rec, params.filter);
      if (!verdict.keep) {
        if (verdict.reason === "keyword") excluded.keyword++;
        else excluded.outside++;
        continue;
      }
      if (verdict.distanceKm !== undefined) rec.distanceKm = verdict.distanceKm;
      records.push(rec);
    }
  }
  return { records, excluded };
}
