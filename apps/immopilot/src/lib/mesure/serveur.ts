import "server-only";
import { createHash } from "node:crypto";
import type { Formule } from "@/content/offre";
import { adminClient } from "@/lib/supabase/server";
import type { EvenementServeur } from "./evenements";
/** Événement constaté par le serveur. Le sujet est une empreinte : elle permet de suivre un essai jusqu'à l'abonnement, sans nommer personne. Compté une seule fois. */
export async function noter(evenement: EvenementServeur, sujet: string, formule: Formule | null = null) {
  const db = adminClient(); if (!db) return; const s = createHash("sha256").update(`pilot-immo:${sujet}`).digest("hex").slice(0, 24);
  const { error } = await db.from("events").upsert({ event: evenement, subject: s, plan: formule, key: `${evenement}:${s}` }, { onConflict: "key", ignoreDuplicates: true });
  if (error) console.error("mesure", error.code); // la mesure ne bloque jamais rien
}
