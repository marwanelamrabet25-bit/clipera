/** Types partagés de la fiche entreprise (serveur → interface). */
import type { Tables } from "@/server/supabase/database.types";

export type FicheStatus = { id: string; label: string; color: string; kind: string };

export type FicheData = {
  company: Tables<"companies">;
  sources: Pick<Tables<"company_sources">, "id" | "provider" | "external_id" | "source_url" | "fetched_at" | "last_verified_at">[];
  contacts: Tables<"company_contacts">[];
  socials: Tables<"company_social_links">[];
  audits: Tables<"digital_audits">[];
  prospect: (Tables<"prospects"> & { status: FicheStatus | null }) | null;
  interactions: Tables<"prospect_interactions">[];
  followUps: Tables<"follow_up_tasks">[];
  history: Tables<"prospect_status_history">[];
  lists: { id: string; name: string; color: string; addedAt: string }[];
  mergeCandidates: {
    id: string;
    reason: string;
    similarity: number | null;
    distanceM: number | null;
    other: { id: string; name: string; legal_name: string | null; city: string | null; postal_code: string | null; address_line: string | null; siret: string | null; website_domain: string | null; phone: string | null };
  }[];
  analyses: { id: string; kind: string; output: string; prompt: string | null; provider: string; model: string; created_at: string }[];
  messages: Tables<"ai_messages">[];
  settings: { default_service: string; default_tone: string; followup_max_count: number } | null;
};

/** Résultat d'une analyse IA (même forme que le schéma validé côté serveur). */
export type AnalysisResult = {
  title: string;
  summary: string;
  facts: { statement: string; source: string }[];
  hypotheses: { statement: string; basis: string }[];
  recommendations: { title: string; detail: string; priority: "haute" | "moyenne" | "basse" }[];
  questions: string[];
  nextAction: string | null;
  missing: string[];
};

export function parseAnalysis(output: string): AnalysisResult | null {
  try {
    const o = JSON.parse(output) as Partial<AnalysisResult>;
    if (typeof o?.title !== "string" || typeof o.summary !== "string") return null;
    return {
      title: o.title,
      summary: o.summary,
      facts: Array.isArray(o.facts) ? o.facts : [],
      hypotheses: Array.isArray(o.hypotheses) ? o.hypotheses : [],
      recommendations: Array.isArray(o.recommendations) ? o.recommendations : [],
      questions: Array.isArray(o.questions) ? o.questions : [],
      nextAction: o.nextAction ?? null,
      missing: Array.isArray(o.missing) ? o.missing : [],
    };
  } catch {
    return null;
  }
}

export const ANALYSIS_LABEL: Record<string, string> = {
  analysis: "Analyse de l'entreprise",
  needs: "Besoins probables",
  angle: "Angle d'approche",
  meeting_prep: "Préparation de rendez-vous",
  summary: "Résumé d'échange",
};

export const MESSAGE_STATUS: Record<string, { label: string; tone: "neutral" | "blue" | "green" }> = {
  draft: { label: "Brouillon", tone: "neutral" },
  saved: { label: "Enregistré", tone: "blue" },
  sent: { label: "Marqué envoyé", tone: "green" },
};

export const MERGE_REASON: Record<string, string> = {
  siret: "Même SIRET",
  siren: "Même SIREN",
  domain: "Même site internet",
  phone: "Même téléphone",
  address: "Même adresse",
  name_location: "Nom proche au même endroit",
};

export const ADMIN_STATUS: Record<string, { label: string; tone: "green" | "red" | "neutral" }> = {
  active: { label: "En activité", tone: "green" },
  closed: { label: "Fermé", tone: "red" },
  unknown: { label: "Activité inconnue", tone: "neutral" },
};
