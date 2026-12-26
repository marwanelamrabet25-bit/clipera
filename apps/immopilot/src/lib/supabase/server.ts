import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient as createRaw } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import type { Database } from "./database.types";

/** Client lié à la session de l'utilisateur : toutes ses requêtes passent par la RLS. */
export async function createClient() {
  const jar = await cookies();
  return createServerClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll(list) {
        try { list.forEach(({ name, value, options }) => jar.set(name, value, options)); } catch { /* Server Component : le proxy rafraîchit la session */ }
      },
    },
  });
}
export type Db = Awaited<ReturnType<typeof createClient>>;

/** Accès « service », réservé à la suppression de compte. Jamais utilisé pour lire ou écrire des données métier. */
export function adminClient() {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) return null;
  return createRaw<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
