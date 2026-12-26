"use client";
import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./database.types";
let c: ReturnType<typeof createBrowserClient<Database>> | undefined;
/** Navigateur : envoi de fichiers uniquement (la RLS du stockage s'applique). */
export const browserClient = () => (c ??= createBrowserClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!));
