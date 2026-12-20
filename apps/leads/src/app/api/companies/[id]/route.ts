import { z } from "zod";
import { ApiError, dbError, readJson, route } from "@/server/api";
import { rescoreCompany } from "@/server/companies/audit";
import { logAudit } from "@/server/crm/prospects";
import { parseWebsite } from "@/domain/normalize/contact";
import type { TablesUpdate } from "@/server/supabase/database.types";

const Patch = z.object({
  name: z.string().trim().min(1).max(300).optional(),
  websiteUrl: z.string().max(500).nullable().optional(),
  categorySlug: z.string().max(60).nullable().optional(),
});

/** Correction manuelle d'une fiche (traçée dans le journal d'audit). */
export const PATCH = route<RouteContext<"/api/companies/[id]">>(async (req, { supabase }, ctx) => {
  const { id } = await ctx.params;
  const b = await readJson(req, Patch);
  const { data: company } = await supabase.from("companies").select("*").eq("id", id).maybeSingle();
  if (!company) throw new ApiError(404, "not_found", "Entreprise introuvable.");
  const update: TablesUpdate<"companies"> = {};
  if (b.name) update.name = b.name;
  if (b.websiteUrl !== undefined) {
    if (b.websiteUrl === null || b.websiteUrl === "") {
      update.website_url = null;
      update.website_domain = null;
      update.website_status = "unknown";
    } else {
      const p = parseWebsite(b.websiteUrl);
      if (!p || p.kind !== "site") throw new ApiError(400, "invalid_url", "Adresse de site invalide (un réseau social ou un annuaire n'est pas un site officiel).");
      update.website_url = p.url;
      update.website_domain = p.domain;
      update.website_status = "found";
      await supabase.from("company_contacts").upsert(
        { company_id: id, kind: "website", value: p.url, value_normalized: p.domain, source: "manual", confidence: "high", status: "verified" },
        { onConflict: "company_id,kind,value_normalized" },
      );
    }
  }
  if (b.categorySlug !== undefined) {
    const { getCategory } = await import("@/domain/categories/catalog");
    const c = b.categorySlug ? getCategory(b.categorySlug) : null;
    update.category_slug = c?.slug ?? null;
    update.category_label = c?.label ?? null;
  }
  await rescoreCompany(supabase, company, undefined, update);
  await logAudit(supabase, "company.corrected", "company", id, { fields: Object.keys(b) });
  return { ok: true };
});

const Delete = z.object({ suppress: z.boolean().default(true), reason: z.string().max(300).default("") });

/**
 * Suppression (droit d'effacement) : la fiche, ses coordonnées, sources, analyses et suivis sont supprimés.
 * Ses identifiants sont ajoutés à la liste d'opposition pour ne plus jamais être collectés.
 */
export const DELETE = route<RouteContext<"/api/companies/[id]">>(async (req, { supabase }, ctx) => {
  const { id } = await ctx.params;
  const b = await readJson(req, Delete);
  const { data: c } = await supabase.from("companies").select("siret, siren, phone, email, website_domain").eq("id", id).maybeSingle();
  if (!c) throw new ApiError(404, "not_found", "Entreprise introuvable.");
  if (b.suppress) {
    const rows = [
      c.siret && { kind: "siret", value: c.siret },
      c.phone && { kind: "phone", value: c.phone },
      c.email && { kind: "email", value: c.email },
      c.website_domain && { kind: "domain", value: c.website_domain },
    ].filter(Boolean) as Array<{ kind: string; value: string }>;
    if (rows.length) {
      const { error } = await supabase.from("suppression_list").upsert(rows.map((r) => ({ ...r, reason: b.reason || "Suppression de la fiche", source: "request" })), { onConflict: "user_id,kind,value", ignoreDuplicates: true });
      if (error) dbError(error);
    }
  }
  const { error } = await supabase.from("companies").delete().eq("id", id);
  if (error) dbError(error);
  await logAudit(supabase, "company.deleted", "company", id, { suppressed: b.suppress });
  return { ok: true };
});
