import { z } from "zod";
import { ApiError, dbError, readJson, route } from "@/server/api";

const Patch = z.object({ status: z.enum(["verified", "unverified", "invalid", "outdated"]), table: z.enum(["contact", "social"]).default("contact") });

/** Marquer une coordonnée comme vérifiée, invalide ou obsolète (correction des données). */
export const PATCH = route<RouteContext<"/api/contacts/[id]">>(async (req, { supabase }, ctx) => {
  const { id } = await ctx.params;
  const b = await readJson(req, Patch);
  const table = b.table === "social" ? "company_social_links" : "company_contacts";
  const { data, error } = await supabase.from(table).update({ status: b.status, last_verified_at: new Date().toISOString() }).eq("id", id).select("id").maybeSingle();
  if (error) dbError(error);
  if (!data) throw new ApiError(404, "not_found", "Coordonnée introuvable.");
  return { ok: true };
});
