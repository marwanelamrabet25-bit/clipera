import "server-only";
import { createHash } from "node:crypto";
import type { Formule } from "@/content/offre";
import { enDirect } from "@/lib/abonnement/stripe";
import { adminClient } from "@/lib/supabase/server";
import type { EvenementServeur } from "./evenements";
/** Événement constaté par le serveur. Le sujet est une empreinte : elle permet de suivre un essai jusqu'à l'abonnement, sans nommer personne. Compté une seule fois. */
export async function noter(evenement: EvenementServeur, sujet: string, formule: Formule | null = null, variante: string | null = null) {
  const db = adminClient(); if (!db) return; const s = createHash("sha256").update(`pilot-immo:${sujet}`).digest("hex").slice(0, 24);
  const { error } = await db.from("events").upsert({ event: evenement, subject: s, plan: formule, variant: variante, test: !enDirect(), key: `${evenement}:${s}` }, { onConflict: "key", ignoreDuplicates: true });
  if (error) console.error("mesure", error.code); // la mesure ne bloque jamais rien
}

/** Ce que la base additionne pour la page Pilotage. Des nombres, jamais une personne. */
export type Mesure = {
  depuis: string | null; visites: Partial<Record<string, number>>; serveur: Partial<Record<string, number>>;
  essais: { finis: number; convertis: number }; retention: { mois: number; abonnes: number; restes: number }[];
  abonnements: { etat: string; formule: Formule | null; nombre: number }[]; lieux: { nom: string; nombre: number }[]; pages: { nom: string; nombre: number }[];
  versions: { id: string; visites: number; clics: number; comptes: number }[];
};
export async function lireMesure(jours: number, experience: string | null): Promise<Mesure | null> {
  const db = adminClient(); if (!db) return null;
  const { data, error } = await db.rpc("measure_summary", { p_since: new Date(Date.now() - jours * 864e5).toISOString(), p_test: !enDirect(), ...(experience ? { p_experiment_since: experience } : {}) });
  if (error) { console.error("mesure", error.code); return null; }
  return data as unknown as Mesure;
}
