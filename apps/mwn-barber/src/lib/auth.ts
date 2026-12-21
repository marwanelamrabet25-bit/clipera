import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createSessionClient } from "@/lib/supabase/server";

export type AdminContext = {
  supabase: Awaited<ReturnType<typeof createSessionClient>>;
  userId: string;
  email: string | null;
};

/**
 * Vérifie la session (signature du jeton) ET le rôle administrateur en base.
 * Utilisé par chaque page et chaque action de l'espace /admin : le proxy n'est qu'un premier filtre.
 */
export const requireAdmin = cache(async (): Promise<AdminContext> => {
  const supabase = await createSessionClient();
  const { data } = await supabase.auth.getClaims();
  const sub = data?.claims?.sub;
  if (!sub) redirect("/admin/login");
  const { data: admin } = await supabase.from("admins").select("user_id").eq("user_id", sub).maybeSingle();
  if (!admin) redirect("/admin/deconnexion?raison=acces");
  return { supabase, userId: sub, email: (data.claims.email as string | undefined) ?? null };
});
