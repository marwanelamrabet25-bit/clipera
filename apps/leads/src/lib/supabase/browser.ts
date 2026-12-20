"use client";
import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/server/supabase/database.types";

/** Client navigateur : clé publiable uniquement (protégée par la RLS). Utilisé pour la connexion. */
export function createBrowserSupabase() {
  return createBrowserClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
}
