import "server-only";
import { adminClient } from "@/lib/supabase/server";
/** L'essai gratuit est proposé une fois par personne et par agence. La trace est gardée côté serveur, hors de portée du navigateur. */
export async function essaiDejaUtilise(uid: string, org: string): Promise<boolean> {
  const db = adminClient(); if (!db) return false;
  const { count, error } = await db.from("trial_uses").select("user_id", { count: "exact", head: true }).or(`user_id.eq.${uid},organization_id.eq.${org}`);
  if (error) throw new Error(`essais ${error.code}`); return !!count;
}
