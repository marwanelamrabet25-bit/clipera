import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { NewSpace } from "@/components/auth/forms";
import { createClient } from "@/lib/supabase/server";
export const metadata: Metadata = { title: "Créer un espace" };
export default async function Page() {
  const db = await createClient(); const { data } = await db.auth.getClaims(); const uid = data?.claims?.sub; if (!uid) redirect("/connexion");
  const { count } = await db.from("organization_members").select("user_id", { count: "exact", head: true }).eq("user_id", uid);
  return <NewSpace first={!count} />;
}
