import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { publicEnv } from "@/lib/env";
import type { Database } from "./database.types";

export type Db = Awaited<ReturnType<typeof createClient>>;

/** Client Supabase côté serveur, lié à la session de l'utilisateur (cookies). Toujours soumis à la RLS. */
export async function createClient() {
  const cookieStore = await cookies();
  await connection();
  const env = publicEnv();
  return createServerClient<Database>(env.supabaseUrl, env.supabaseKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Server Component : le proxy rafraîchit la session.
        }
      },
    },
  });
}
