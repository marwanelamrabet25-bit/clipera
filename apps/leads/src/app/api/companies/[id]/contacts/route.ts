import { z } from "zod";
import { ApiError, dbError, readJson, route } from "@/server/api";
import { rescoreCompany } from "@/server/companies/audit";
import { formatPhone, normalizeEmail, normalizePhone, parseWebsite, socialHandle } from "@/domain/normalize/contact";

const Body = z.object({ kind: z.enum(["phone", "email", "social"]), value: z.string().trim().min(3).max(500), label: z.string().max(80).optional() });

/** Ajout manuel d'une coordonnée vérifiée par l'utilisateur (source « manuel », confiance élevée). */
export const POST = route<RouteContext<"/api/companies/[id]/contacts">>(async (req, { supabase }, ctx) => {
  const { id } = await ctx.params;
  const b = await readJson(req, Body);
  const { data: company } = await supabase.from("companies").select("*").eq("id", id).maybeSingle();
  if (!company) throw new ApiError(404, "not_found", "Entreprise introuvable.");
  const patch: { phone?: string; email?: string } = {};
  if (b.kind === "phone") {
    const p = normalizePhone(b.value);
    if (!p) throw new ApiError(400, "invalid", "Numéro de téléphone invalide.");
    const { error } = await supabase.from("company_contacts").upsert({ company_id: id, kind: "phone", value: formatPhone(p), value_normalized: p, label: b.label ?? null, source: "manual", confidence: "high", status: "verified" }, { onConflict: "company_id,kind,value_normalized" });
    if (error) dbError(error);
    if (!company.phone) patch.phone = p;
  } else if (b.kind === "email") {
    const e = normalizeEmail(b.value);
    if (!e) throw new ApiError(400, "invalid", "Adresse e-mail invalide.");
    const { error } = await supabase.from("company_contacts").upsert({ company_id: id, kind: "email", value: e, value_normalized: e, label: b.label ?? null, source: "manual", confidence: "high", status: "verified" }, { onConflict: "company_id,kind,value_normalized" });
    if (error) dbError(error);
    if (!company.email) patch.email = e;
  } else {
    const p = parseWebsite(b.value);
    if (!p || p.kind !== "social" || !p.network) throw new ApiError(400, "invalid", "Lien de réseau social non reconnu.");
    const { error } = await supabase.from("company_social_links").upsert({ company_id: id, network: p.network, url: p.url, handle: socialHandle(p.url), source: "manual", confidence: "high", status: "verified" }, { onConflict: "company_id,network,url" });
    if (error) dbError(error);
  }
  await rescoreCompany(supabase, company, undefined, patch);
  return { ok: true };
});
