import { z } from "zod";
import { ApiError, readJson, route } from "@/server/api";
import { rescoreCompany } from "@/server/companies/audit";

const Body = z.object({ targetId: z.string().uuid(), sourceId: z.string().uuid(), candidateId: z.string().uuid().optional() });

/** Fusion manuelle de deux fiches (doublon confirmé) : la cible conserve ses valeurs, la source la complète. */
export const POST = route(async (req, { supabase }) => {
  const b = await readJson(req, Body);
  if (b.targetId === b.sourceId) throw new ApiError(400, "same", "Impossible de fusionner une fiche avec elle-même.");
  const { error } = await supabase.rpc("merge_companies", { p_target: b.targetId, p_source: b.sourceId });
  if (error) {
    if (error.message.includes("company_not_found")) throw new ApiError(404, "not_found", "Fiche introuvable.");
    throw new ApiError(500, "merge_failed", "Fusion impossible.");
  }
  const { data } = await supabase.from("companies").select("*").eq("id", b.targetId).single();
  if (data) await rescoreCompany(supabase, data);
  return { ok: true };
});
