import { z } from "zod";
import { readJson, route } from "@/server/api";
import { findContactWithAi } from "@/server/ai/contact-finder";
import { runAi } from "@/server/ai/run";

export const maxDuration = 120;

const Body = z.object({ skipIfPhone: z.boolean().optional() });

/** Recherche web du téléphone d'une entreprise par l'IA (une entreprise par appel, déclenchée par l'utilisateur). */
export const POST = route<RouteContext<"/api/companies/[id]/find-contact">>(async (req, { supabase }, ctx) => {
  const { id } = await ctx.params;
  const { skipIfPhone } = await readJson(req, Body);
  if (skipIfPhone) {
    const { data } = await supabase.from("companies").select("has_phone").eq("id", id).maybeSingle();
    if (data?.has_phone) return { skipped: "has_phone" as const };
  }
  return runAi(() => findContactWithAi(supabase, id));
});
