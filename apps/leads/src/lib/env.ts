/**
 * Variables d'environnement. Seules les variables NEXT_PUBLIC_* sont exposées au navigateur :
 * l'URL Supabase et la clé publiable (protégée par la RLS). Aucun secret n'est préfixé NEXT_PUBLIC_.
 */
export function publicEnv() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!supabaseUrl || !supabaseKey) {
    throw new Error(
      "Configuration manquante : NEXT_PUBLIC_SUPABASE_URL et NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY doivent être définies (voir .env.example).",
    );
  }
  return { supabaseUrl, supabaseKey };
}

export const APP_VERSION = "1.0.0";
