import { z } from "zod";
import { readJson, route } from "@/server/api";
import { ensureProspects, logAudit } from "@/server/crm/prospects";

const Body = z.object({ companyIds: z.array(z.string().uuid()).min(1).max(2000) });

/** Enregistrer des entreprises comme prospects suivis. */
export const POST = route(async (req, { supabase }) => {
  const { companyIds } = await readJson(req, Body);
  const map = await ensureProspects(supabase, companyIds);
  await logAudit(supabase, "prospects.saved", "prospect", null, { count: map.size });
  return { prospects: Object.fromEntries(map) };
});
