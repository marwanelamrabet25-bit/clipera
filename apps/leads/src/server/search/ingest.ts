import "server-only";

/**
 * Intégration d'enregistrements de sources dans le catalogue :
 * rapprochement (règles de src/domain/companies/match.ts), fusion par champ, provenance détaillée,
 * coordonnées avec source et date, réseaux sociaux, score, résultats de la recherche.
 */
import { randomUUID } from "node:crypto";
import { auditFactsFromRow, emptyCompanyRow, finalizeRow, mergeRecordIntoRow, type CompanyRow } from "@/domain/companies/merge";
import { matchRecord } from "@/domain/companies/match";
import type { MatchCandidate, NormalizedRecord } from "@/domain/companies/types";
import { formatPhone, isSharedHostingDomain, normalizeAddress } from "@/domain/normalize/contact";
import { normalizeName } from "@/domain/normalize/text";
import type { Json, Tables, TablesInsert } from "@/server/supabase/database.types";
import type { Db } from "@/server/supabase/server";

export type IngestResult = {
  results: Array<{ companyId: string; provider: string; distanceKm: number | null }>;
  created: number;
  updated: number;
  uncertain: number;
};

const BATCH = 80;

function toCandidate(row: CompanyRow): MatchCandidate {
  return {
    id: row.id,
    siret: row.siret,
    osm_id: row.osm_id,
    name: row.name,
    legal_name: row.legal_name,
    brand_name: row.brand_name,
    address_normalized: row.address_normalized,
    postal_code: row.postal_code,
    city_code: row.city_code,
    latitude: row.latitude,
    longitude: row.longitude,
    website_domain: row.website_domain,
    phone: row.phone,
  };
}

export async function ingestRecords(db: Db, records: NormalizedRecord[], opts: { jobId?: string } = {}): Promise<IngestResult> {
  const out: IngestResult = { results: [], created: 0, updated: 0, uncertain: 0 };
  for (let i = 0; i < records.length; i += BATCH) {
    const r = await ingestBatch(db, records.slice(i, i + BATCH));
    out.results.push(...r.results);
    out.created += r.created;
    out.updated += r.updated;
    out.uncertain += r.uncertain;
  }
  if (opts.jobId && out.results.length) {
    const items = out.results.map((r) => ({ company_id: r.companyId, provider: r.provider, distance_km: r.distanceKm }));
    const { error } = await db.rpc("add_search_results", { p_job_id: opts.jobId, p_items: items as unknown as Json });
    if (error) throw new Error(`add_search_results: ${error.message}`);
  }
  return out;
}

/** Retire les enregistrements présents dans la liste d'opposition (« ne plus collecter / contacter »). */
async function withoutSuppressed(db: Db, records: NormalizedRecord[]): Promise<NormalizedRecord[]> {
  const values = new Set<string>();
  for (const r of records) {
    if (r.siret) values.add(r.siret);
    if (r.siren) values.add(r.siren);
    r.phones.forEach((p) => values.add(p));
    r.emails.forEach((e) => values.add(e));
    if (r.website?.domain) values.add(r.website.domain);
  }
  if (!values.size) return records;
  const { data, error } = await db.from("suppression_list").select("kind, value").in("value", [...values]);
  if (error) throw new Error(error.message);
  if (!data?.length) return records;
  const blocked = new Set(data.map((d) => `${d.kind}:${d.value}`));
  return records.filter(
    (r) =>
      !(r.siret && blocked.has(`siret:${r.siret}`)) &&
      !(r.siren && blocked.has(`siren:${r.siren}`)) &&
      !r.phones.some((p) => blocked.has(`phone:${p}`)) &&
      !r.emails.some((e) => blocked.has(`email:${e}`)) &&
      !(r.website?.domain && blocked.has(`domain:${r.website.domain}`)),
  );
}

async function ingestBatch(db: Db, input: NormalizedRecord[]): Promise<IngestResult> {
  const now = new Date().toISOString();
  const records = await withoutSuppressed(db, input);
  if (!records.length) return { results: [], created: 0, updated: 0, uncertain: 0 };

  // 1. Candidats au rapprochement, en une requête indexée
  const items = records.map((rec, i) => {
    const domain = rec.website?.domain && !isSharedHostingDomain(rec.website.domain) ? rec.website.domain : null;
    const addr = rec.addressLine && /^\d/.test(rec.addressLine.trim()) ? normalizeAddress(rec.addressLine, rec.postalCode) : null;
    return {
      i,
      siret: rec.siret ?? null,
      osm: rec.osmId ?? null,
      phone: rec.phones[0] ?? null,
      domain,
      addr,
      postal: rec.postalCode ?? null,
      name: normalizeName(rec.name),
      lat: rec.lat ?? null,
      lon: rec.lon ?? null,
    };
  });
  const { data: candRows, error: candErr } = await db.rpc("match_candidates", { p_items: items as unknown as Json });
  if (candErr) throw new Error(`match_candidates: ${candErr.message}`);
  const candidatesByItem = new Map<number, MatchCandidate[]>();
  for (const c of candRows ?? []) {
    const list = candidatesByItem.get(c.item) ?? [];
    list.push(c as MatchCandidate);
    candidatesByItem.set(c.item, list);
  }

  // 2. Décision de rapprochement
  type Decision = { rec: NormalizedRecord; targetId: string; uncertainWith?: { id: string; reason: string; similarity: number; distanceM: number | null } };
  const decisions: Decision[] = [];
  const pendingNew = new Map<string, CompanyRow>(); // fiches créées dans ce lot
  for (const [i, rec] of records.entries()) {
    const fromDb = candidatesByItem.get(i) ?? [];
    let m = matchRecord(rec, fromDb);
    if (m.type === "none" && pendingNew.size) {
      // Doublons au sein d'un même lot (ex. nœud et bâtiment OSM pour le même commerce)
      m = matchRecord(rec, [...pendingNew.values()].map(toCandidate));
    }
    if (m.type === "match") {
      decisions.push({ rec, targetId: m.companyId });
      if (pendingNew.has(m.companyId)) pendingNew.set(m.companyId, mergeRecordIntoRow(pendingNew.get(m.companyId)!, rec, now));
      continue;
    }
    const id = randomUUID();
    pendingNew.set(id, mergeRecordIntoRow(emptyCompanyRow(id, now), rec, now));
    decisions.push({
      rec,
      targetId: id,
      uncertainWith: m.type === "uncertain" ? { id: m.companyId, reason: m.reason, similarity: m.similarity, distanceM: m.distanceM } : undefined,
    });
  }

  // 3. Fiches existantes concernées + leurs contacts, réseaux, sources et dernier audit
  const existingIds = [...new Set(decisions.filter((d) => !pendingNew.has(d.targetId)).map((d) => d.targetId))];
  const allIds = [...new Set(decisions.map((d) => d.targetId))];
  const [existingRes, contactsRes, socialsRes, sourcesRes] = await Promise.all([
    existingIds.length ? db.from("companies").select("*").in("id", existingIds) : Promise.resolve({ data: [] as CompanyRow[], error: null }),
    existingIds.length
      ? db.from("company_contacts").select("*").in("company_id", existingIds)
      : Promise.resolve({ data: [] as Tables<"company_contacts">[], error: null }),
    existingIds.length
      ? db.from("company_social_links").select("company_id, network, url").in("company_id", existingIds)
      : Promise.resolve({ data: [] as Array<{ company_id: string; network: string; url: string }>, error: null }),
    existingIds.length
      ? db.from("company_sources").select("company_id, provider").in("company_id", existingIds)
      : Promise.resolve({ data: [] as Array<{ company_id: string; provider: string }>, error: null }),
  ]);
  for (const r of [existingRes, contactsRes, socialsRes, sourcesRes]) if (r.error) throw new Error(r.error.message);

  const rows = new Map<string, CompanyRow>(pendingNew);
  for (const row of existingRes.data ?? []) rows.set(row.id, row);
  const auditedIds = (existingRes.data ?? []).filter((r) => r.last_audit_at).map((r) => r.id);
  const audits = new Map<string, Tables<"digital_audits">>();
  if (auditedIds.length) {
    const { data, error } = await db.from("digital_audits").select("*").in("company_id", auditedIds).order("analyzed_at", { ascending: false });
    if (error) throw new Error(error.message);
    for (const a of data ?? []) if (!audits.has(a.company_id)) audits.set(a.company_id, a);
  }

  // Fiches existantes : application des enregistrements
  for (const d of decisions) {
    if (pendingNew.has(d.targetId)) continue;
    const row = rows.get(d.targetId);
    if (!row) continue; // supprimée entre-temps : ignorée
    rows.set(d.targetId, mergeRecordIntoRow(row, d.rec, now));
  }

  // 4. Coordonnées et réseaux sociaux (avec provenance), sources
  const contactRows = new Map<string, TablesInsert<"company_contacts">>();
  const touchedContacts = new Set<string>();
  for (const c of contactsRes.data ?? []) contactRows.set(`${c.company_id}|${c.kind}|${c.value_normalized}`, c);
  const socialKeys = new Set((socialsRes.data ?? []).map((s) => `${s.company_id}|${s.network}|${s.url}`));
  const networksBy = new Map<string, Set<string>>();
  for (const s of socialsRes.data ?? []) networksBy.set(s.company_id, (networksBy.get(s.company_id) ?? new Set()).add(s.network));
  const sourcesBy = new Map<string, Set<string>>();
  for (const s of sourcesRes.data ?? []) sourcesBy.set(s.company_id, (sourcesBy.get(s.company_id) ?? new Set()).add(s.provider));

  const newSocials: TablesInsert<"company_social_links">[] = [];
  const sourceRows: TablesInsert<"company_sources">[] = [];
  const socialOnly = new Set<string>();

  const addContact = (companyId: string, kind: "phone" | "email" | "website", value: string, normalized: string, rec: NormalizedRecord) => {
    const key = `${companyId}|${kind}|${normalized}`;
    touchedContacts.add(key);
    const existing = contactRows.get(key);
    if (existing) {
      const confirmed = existing.source !== rec.provider;
      contactRows.set(key, {
        ...existing,
        confidence: confirmed ? "high" : existing.confidence,
        label: confirmed ? `Confirmé par ${rec.provider === "osm" ? "OpenStreetMap" : "SIRENE"}` : existing.label,
        last_verified_at: now,
      });
      return;
    }
    contactRows.set(key, {
      company_id: companyId,
      kind,
      value,
      value_normalized: normalized,
      source: rec.provider,
      source_url: rec.sourceUrl,
      confidence: "medium",
      status: "unverified",
      first_seen_at: now,
      last_verified_at: now,
    });
  };

  for (const d of decisions) {
    const { rec, targetId } = d;
    if (!rows.has(targetId)) continue;
    sourcesBy.set(targetId, (sourcesBy.get(targetId) ?? new Set()).add(rec.provider));
    sourceRows.push({
      company_id: targetId,
      provider: rec.provider,
      external_id: rec.externalId,
      source_url: rec.sourceUrl,
      payload: rec.payload as Json,
      fetched_at: rec.fetchedAt,
      last_verified_at: now,
    });
    for (const p of rec.phones) addContact(targetId, "phone", formatPhone(p), p, rec);
    for (const e of rec.emails) addContact(targetId, "email", e, e, rec);
    if (rec.website) addContact(targetId, "website", rec.website.url, rec.website.domain, rec);
    if (rec.websiteNotOfficial?.kind === "social") socialOnly.add(targetId);
    for (const s of rec.socials) {
      const key = `${targetId}|${s.network}|${s.url}`;
      networksBy.set(targetId, (networksBy.get(targetId) ?? new Set()).add(s.network));
      if (socialKeys.has(key)) continue;
      socialKeys.add(key);
      newSocials.push({ company_id: targetId, network: s.network, url: s.url, handle: s.handle, source: rec.provider === "osm" ? "osm" : "manual", source_url: rec.sourceUrl, confidence: "medium", status: "unverified" });
    }
  }

  // 5. Champs dérivés + score
  const finalRows: CompanyRow[] = [];
  for (const [id, row] of rows) {
    if (!decisions.some((d) => d.targetId === id)) continue;
    const prevInputs = (row.score_details as { inputs?: { websiteIsSocialOnly?: boolean } } | null)?.inputs;
    finalRows.push(
      finalizeRow(row, {
        sources: [...(sourcesBy.get(id) ?? [])],
        socialNetworks: [...(networksBy.get(id) ?? [])],
        audit: auditFactsFromRow(audits.get(id)),
        websiteIsSocialOnly: socialOnly.has(id) || Boolean(prevInputs?.websiteIsSocialOnly && !row.website_url),
      }),
    );
  }

  // 6. Écritures (fiches d'abord : les autres tables y font référence)
  if (finalRows.length) {
    const { error } = await db.from("companies").upsert(finalRows, { onConflict: "id" });
    if (error) {
      if (error.code === "23505" && records.length > 1) {
        // Conflit d'unicité (SIRET/OSM inséré en parallèle) : traitement unitaire pour isoler le cas.
        const merged: IngestResult = { results: [], created: 0, updated: 0, uncertain: 0 };
        for (const rec of records) {
          const r = await ingestBatch(db, [rec]);
          merged.results.push(...r.results);
          merged.created += r.created;
          merged.updated += r.updated;
          merged.uncertain += r.uncertain;
        }
        return merged;
      }
      throw new Error(`companies upsert: ${error.message}`);
    }
  }
  const writes = await Promise.all([
    sourceRows.length ? db.from("company_sources").upsert(dedupeBy(sourceRows, (s) => `${s.provider}|${s.external_id}`), { onConflict: "provider,external_id" }) : null,
    touchedContacts.size
      ? db.from("company_contacts").upsert(
          [...touchedContacts]
            .map((k) => contactRows.get(k)!)
            .filter((c) => allIds.includes(c.company_id))
            .map((c) => ({
              company_id: c.company_id,
              kind: c.kind,
              value: c.value,
              value_normalized: c.value_normalized,
              label: c.label ?? null,
              source: c.source,
              source_url: c.source_url ?? null,
              confidence: c.confidence ?? "medium",
              status: c.status ?? "unverified",
              first_seen_at: c.first_seen_at ?? now,
              last_verified_at: c.last_verified_at ?? now,
            })),
          { onConflict: "company_id,kind,value_normalized", defaultToNull: false },
        )
      : null,
    newSocials.length ? db.from("company_social_links").upsert(newSocials, { onConflict: "company_id,network,url", ignoreDuplicates: true }) : null,
  ]);
  for (const w of writes) if (w?.error) throw new Error(w.error.message);

  const mergeRows = decisions
    .filter((d) => d.uncertainWith)
    .map((d) => ({
      company_id: d.targetId,
      candidate_id: d.uncertainWith!.id,
      reason: d.uncertainWith!.reason,
      similarity: d.uncertainWith!.similarity,
      distance_m: d.uncertainWith!.distanceM,
    }));
  if (mergeRows.length) {
    const { error } = await db.from("merge_candidates").upsert(mergeRows, { onConflict: "company_id,candidate_id", ignoreDuplicates: true });
    if (error) throw new Error(error.message);
  }

  return {
    results: decisions.filter((d) => rows.has(d.targetId)).map((d) => ({ companyId: d.targetId, provider: d.rec.provider, distanceKm: d.rec.distanceKm ?? null })),
    created: pendingNew.size,
    updated: existingIds.length,
    uncertain: mergeRows.length,
  };
}

function dedupeBy<T>(arr: T[], key: (t: T) => string): T[] {
  const m = new Map<string, T>();
  for (const x of arr) m.set(key(x), x);
  return [...m.values()];
}
