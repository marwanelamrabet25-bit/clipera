import "server-only";
import { ApiError } from "@/server/api";
import type { Db } from "@/server/supabase/server";

/** Transforme des entreprises découvertes en prospects suivis (sans doublon), et renvoie leurs identifiants. */
export async function ensureProspects(db: Db, companyIds: string[]): Promise<Map<string, string>> {
  const ids = [...new Set(companyIds)];
  if (!ids.length) return new Map();
  const { data: def } = await db.from("prospect_statuses").select("id").eq("is_default", true).maybeSingle();
  const { error } = await db.from("prospects").upsert(
    ids.map((company_id) => ({ company_id, status_id: def?.id ?? null })),
    { onConflict: "user_id,company_id", ignoreDuplicates: true },
  );
  if (error) {
    if (error.code === "23503") throw new ApiError(404, "not_found", "Entreprise introuvable.");
    throw new ApiError(500, "db_error", "Impossible d'enregistrer les prospects.");
  }
  const map = new Map<string, string>();
  for (let i = 0; i < ids.length; i += 300) {
    const { data } = await db.from("prospects").select("id, company_id").in("company_id", ids.slice(i, i + 300));
    for (const p of data ?? []) map.set(p.company_id, p.id);
  }
  return map;
}

export async function logAudit(db: Db, action: string, entityType: string, entityId: string | null, details?: Record<string, unknown>) {
  await db.from("audit_logs").insert({ action, entity_type: entityType, entity_id: entityId, details: (details ?? null) as never });
}
