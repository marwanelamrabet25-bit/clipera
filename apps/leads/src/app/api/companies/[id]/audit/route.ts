import { ApiError, route } from "@/server/api";
import { auditCompanyWebsite } from "@/server/companies/audit";

export const maxDuration = 60;

/** Analyse du site officiel à la demande (robots.txt respecté, 3 requêtes maximum). */
export const POST = route<RouteContext<"/api/companies/[id]/audit">>(async (_req, { supabase, id: userId }, ctx) => {
  const { id } = await ctx.params;
  const r = await auditCompanyWebsite(supabase, id, { userId });
  if (r.reason === "not_found") throw new ApiError(404, "not_found", "Entreprise introuvable.");
  if (r.reason === "no_website") throw new ApiError(400, "no_website", "Aucun site connu pour cette entreprise : ajoutez-le d'abord dans l'onglet Contact.");
  return { audit: r.audit };
});
