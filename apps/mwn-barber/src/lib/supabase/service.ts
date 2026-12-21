import "server-only";
import { createClient } from "@supabase/supabase-js";
import { env } from "@/lib/env";

/**
 * Accès « service » réservé au serveur : parcours public (après anti-spam), file d'e-mails,
 * synchronisation des agendas. Ne jamais l'utiliser pour une action d'administration :
 * celles-ci passent par le client de session et la vérification du rôle administrateur.
 */
export function serviceClient() {
  return createClient(env.supabaseUrl(), env.supabaseSecretKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
  });
}
