/**
 * Résolution d'identité : une entreprise peut être décrite par plusieurs sources.
 *
 * Ordre de priorité : SIRET → identifiant OSM → téléphone → domaine → adresse normalisée → nom + localisation.
 * Règle absolue : jamais de fusion sur la seule base d'un nom proche. Les cas incertains sont
 * signalés (fusion manuelle proposée) et créent une fiche distincte.
 */
import { distanceKm } from "@/domain/geo/geometry";
import { isSharedHostingDomain, normalizeAddress } from "@/domain/normalize/contact";
import { nameSimilarity } from "@/domain/normalize/text";
import type { MatchCandidate, NormalizedRecord } from "./types";

export type MatchRule = "siret" | "osm_id" | "phone" | "domain" | "address" | "name_location";

export type MatchResult =
  | { type: "match"; companyId: string; rule: MatchRule; similarity?: number; distanceM?: number }
  | { type: "uncertain"; companyId: string; reason: string; similarity: number; distanceM: number | null }
  | { type: "none" };

function bestNameSimilarity(rec: NormalizedRecord, c: MatchCandidate): number {
  const recNames = [rec.name, rec.brandName, rec.legalName].filter(Boolean) as string[];
  const candNames = [c.name, c.brand_name, c.legal_name].filter(Boolean) as string[];
  let best = 0;
  for (const a of recNames) for (const b of candNames) best = Math.max(best, nameSimilarity(a, b));
  return best;
}

function distanceMeters(rec: NormalizedRecord, c: MatchCandidate): number | null {
  if (rec.lat == null || rec.lon == null || c.latitude == null || c.longitude == null) return null;
  return distanceKm({ lat: rec.lat, lon: rec.lon }, { lat: c.latitude, lon: c.longitude }) * 1000;
}

/** Une adresse n'identifie un lieu que si elle comporte un numéro de voie. */
function hasStreetNumber(addressKey: string): boolean {
  return /^\d+/.test(addressKey);
}

export function matchRecord(rec: NormalizedRecord, candidates: readonly MatchCandidate[]): MatchResult {
  // 1-2. Identifiants exacts
  if (rec.siret) {
    const c = candidates.find((x) => x.siret === rec.siret);
    if (c) return { type: "match", companyId: c.id, rule: "siret" };
  }
  if (rec.osmId) {
    const c = candidates.find((x) => x.osm_id === rec.osmId);
    if (c) return { type: "match", companyId: c.id, rule: "osm_id" };
  }

  const recAddress = normalizeAddress(rec.addressLine, rec.postalCode);
  let uncertain: MatchResult | null = null;
  let best: { result: MatchResult; strength: number } | null = null;

  for (const c of candidates) {
    // Deux SIRET (ou deux identifiants OSM) différents désignent deux établissements différents.
    if (rec.siret && c.siret && rec.siret !== c.siret) continue;
    if (rec.osmId && c.osm_id && rec.osmId !== c.osm_id) continue;

    const sim = bestNameSimilarity(rec, c);
    const dist = distanceMeters(rec, c);
    const near = (m: number) => dist != null && dist <= m;
    const samePostal = Boolean(rec.postalCode && c.postal_code && rec.postalCode === c.postal_code);

    const consider = (rule: MatchRule, strength: number) => {
      if (!best || strength > best.strength) {
        best = { result: { type: "match", companyId: c.id, rule, similarity: sim, distanceM: dist ?? undefined }, strength };
      }
    };

    // 3. Même téléphone, même secteur géographique, noms compatibles
    if (rec.phones.length && c.phone && rec.phones.includes(c.phone) && (near(400) || samePostal) && sim >= 0.3) {
      consider("phone", 5);
      continue;
    }
    // 4. Même domaine (hors hébergements partagés), même lieu
    if (rec.website && c.website_domain && rec.website.domain === c.website_domain && !isSharedHostingDomain(c.website_domain)) {
      if (near(250) || (recAddress && recAddress === c.address_normalized) || (samePostal && sim >= 0.5)) {
        consider("domain", 4);
        continue;
      }
    }
    // 5. Même adresse (avec numéro) et noms compatibles
    if (recAddress && hasStreetNumber(recAddress) && recAddress === c.address_normalized && sim >= 0.5) {
      consider("address", 3);
      continue;
    }
    // 6. Nom très proche ET même emplacement
    if ((sim >= 0.8 && near(120)) || (sim >= 0.65 && near(35))) {
      consider("name_location", 2);
      continue;
    }
    // Cas incertain : nom proche, emplacement voisin → proposé à la fusion manuelle, jamais fusionné.
    if (sim >= 0.6 && (near(500) || (dist == null && samePostal))) {
      const reason = dist != null ? `Nom proche (${Math.round(sim * 100)} %) à ${Math.round(dist)} m` : `Nom proche (${Math.round(sim * 100)} %), même code postal`;
      if (!uncertain || (uncertain.type === "uncertain" && sim > uncertain.similarity)) {
        uncertain = { type: "uncertain", companyId: c.id, reason, similarity: sim, distanceM: dist };
      }
    }
  }

  if (best) return (best as { result: MatchResult }).result;
  return uncertain ?? { type: "none" };
}
