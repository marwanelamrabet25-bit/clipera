import { dbError, route } from "@/server/api";

/** Applique la durée de conservation choisie (résultats anciens, fiches jamais suivies, cache expiré). */
export const POST = route(async (_req, { supabase }) => {
  const { data, error } = await supabase.rpc("apply_retention");
  if (error) dbError(error);
  return { result: data };
});
