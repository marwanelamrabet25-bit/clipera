import { ApiError, route } from "@/server/api";
import { rescoreCompany } from "@/server/companies/audit";
import { describeError } from "@/server/providers/http";
import { fetchBySiret } from "@/server/providers/sirene";
import { ingestRecords } from "@/server/search/ingest";

/** Revérifie la fiche auprès du registre officiel (SIRENE) à partir de son SIRET. */
export const POST = route<RouteContext<"/api/companies/[id]/refresh">>(async (_req, { supabase }, ctx) => {
  const { id } = await ctx.params;
  const { data: company } = await supabase.from("companies").select("*").eq("id", id).maybeSingle();
  if (!company) throw new ApiError(404, "not_found", "Entreprise introuvable.");
  if (!company.siret) throw new ApiError(400, "no_siret", "Cette fiche n'a pas de SIRET : vérification auprès du registre impossible.");
  try {
    const out = await fetchBySiret(company.siret);
    await supabase.rpc("record_provider_call", { p_provider: "sirene", p_ok: true });
    if (out.excluded.opposition > 0 || out.excluded.restricted > 0) {
      return { updated: false, message: "L'établissement est désormais en opposition ou à diffusion restreinte dans le registre : il ne doit plus être prospecté." };
    }
    if (!out.records.length) return { updated: false, message: "Établissement introuvable dans le registre (fermé ou non diffusible)." };
    await ingestRecords(supabase, out.records);
    const { data: fresh } = await supabase.from("companies").select("*").eq("id", id).single();
    if (fresh) await rescoreCompany(supabase, fresh);
    return { updated: true };
  } catch (e) {
    const err = describeError(e);
    await supabase.rpc("record_provider_call", { p_provider: "sirene", p_ok: false, p_error_code: err.code, p_error_message: err.message });
    throw new ApiError(502, "provider_error", `SIRENE : ${err.message}`);
  }
});
