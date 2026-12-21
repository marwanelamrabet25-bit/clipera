import "server-only";
import { serviceClient } from "@/lib/supabase/service";

/**
 * Limitation par fenêtre fixe, stockée en base (fonctionne sur plusieurs instances serverless).
 * En cas d'erreur de la base, on laisse passer : les autres protections (verrou, contrainte) restent actives.
 */
export async function allow(key: string, max: number, windowSeconds: number): Promise<boolean> {
  const { data, error } = await serviceClient().rpc("check_rate_limit", {
    p_key: key,
    p_max: max,
    p_window_seconds: windowSeconds,
  });
  if (error) {
    console.error("[rate-limit]", error.message);
    return true;
  }
  return data === true;
}
