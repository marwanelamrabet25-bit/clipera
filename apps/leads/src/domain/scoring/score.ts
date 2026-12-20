/**
 * Score d'opportunité commerciale (0-100).
 *
 * Le score NE prédit PAS la volonté d'achat : il mesure des opportunités observables
 * (présence web, qualité mesurée du site, réseaux sociaux, joignabilité) dans les sources consultées.
 * Chaque point est justifié par une raison affichée. Aucune caractéristique personnelle
 * (âge, nationalité, identité du dirigeant…) n'est utilisée.
 */
import type { AdminStatus, WebsiteStatus } from "@/domain/companies/types";

export const SCORE_VERSION = 1;

export type AuditFacts = {
  outcome: "ok" | "unreachable" | "blocked_by_robots" | "error";
  https: boolean | null;
  hasViewport: boolean | null;
  responseMs: number | null;
  title: string | null;
  metaDescription: string | null;
  h1Count: number | null;
  hasContactForm: boolean | null;
  phonesFound: number | null;
  emailsFound: number | null;
  hasLocalInfo: boolean | null;
  copyrightYear: number | null;
  analyzedAt: string;
};

export type ScoreInput = {
  adminStatus: AdminStatus;
  websiteStatus: WebsiteStatus;
  /** Une URL publiée comme « site » n'est qu'une page de réseau social ou d'annuaire. */
  websiteIsSocialOnly: boolean;
  audit: AuditFacts | null;
  hasPhone: boolean;
  hasEmail: boolean;
  socialNetworks: string[];
  /** Sources réellement consultées pour cette fiche. */
  sources: string[];
  visualSector: boolean;
  commercialOpposition: boolean;
  now?: Date;
};

export type ScoreReason = { code: string; label: string; effect: "plus" | "minus" | "info" };

export type ScoreResult = {
  score: number;
  subscores: { siteCreation: number; redesign: number; social: number; seo: number; communication: number };
  reasons: ScoreReason[];
  limits: string[];
  version: number;
};

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

export function computeScore(input: ScoreInput): ScoreResult {
  const now = input.now ?? new Date();
  const reasons: ScoreReason[] = [];
  const limits: string[] = ["Score indicatif fondé sur des signaux observables : il ne prédit pas l'intention d'achat."];
  const plus = (code: string, label: string) => reasons.push({ code, label, effect: "plus" });
  const minus = (code: string, label: string) => reasons.push({ code, label, effect: "minus" });
  const info = (code: string, label: string) => reasons.push({ code, label, effect: "info" });

  const consulted = input.sources.length ? input.sources.join(", ") : "aucune";
  const audit = input.audit;

  // ─── Création de site ─────────────────────────────────────────────────────
  let siteCreation: number;
  switch (input.websiteStatus) {
    case "none_found":
      siteCreation = 75;
      if (input.websiteIsSocialOnly) {
        siteCreation = 82;
        plus("social_as_website", "Seule une page de réseau social ou d'annuaire est indiquée comme site");
      } else {
        plus("no_website_found", `Aucun site officiel identifié dans les sources consultées (${consulted})`);
      }
      limits.push("L'absence de site n'est pas prouvée : elle signifie qu'aucune source consultée n'en mentionne.");
      break;
    case "unknown":
      siteCreation = 45;
      info("website_unknown", "Présence web non déterminée : le registre SIRENE ne recense pas les sites internet");
      limits.push("Présence web inconnue : croiser avec OpenStreetMap ou vérifier manuellement.");
      break;
    case "unreachable":
      siteCreation = 40;
      plus("website_unreachable", "Site mentionné mais inaccessible lors de la dernière analyse");
      limits.push("Un site inaccessible peut l'être temporairement : il n'est pas considéré comme inexistant.");
      break;
    default:
      siteCreation = 5;
      info("has_website", "Un site internet est identifié");
  }

  // ─── Refonte / modernisation (mesures réelles uniquement) ────────────────
  let redesign = 0;
  if (audit && audit.outcome === "ok") {
    if (audit.hasViewport === false) {
      redesign += 28;
      plus("no_viewport", "Pas de balise viewport : site probablement non adapté au mobile");
    }
    if (audit.https === false) {
      redesign += 15;
      plus("no_https", "Site non sécurisé (pas de HTTPS)");
    }
    if (audit.responseMs != null && audit.responseMs > 3500) {
      redesign += 12;
      plus("slow", `Temps de réponse observé élevé (${(audit.responseMs / 1000).toFixed(1)} s)`);
    }
    if (audit.copyrightYear != null && audit.copyrightYear <= now.getFullYear() - 4) {
      redesign += 15;
      plus("outdated", `Mention de copyright ancienne (${audit.copyrightYear}) : informations possiblement obsolètes`);
    }
    if (audit.hasContactForm === false) {
      redesign += 10;
      plus("no_form", "Aucun formulaire de contact détecté sur les pages analysées");
    }
    if (!audit.phonesFound && !audit.emailsFound) {
      redesign += 10;
      plus("no_contact_on_site", "Aucune coordonnée (téléphone, e-mail) détectée sur le site");
    }
    if (redesign === 0) minus("site_ok", "Le site analysé ne présente pas de faiblesse majeure mesurable");
  } else if (audit && audit.outcome === "unreachable") {
    redesign = 45;
  } else if (input.websiteStatus === "found") {
    redesign = 25;
    limits.push("Site identifié mais pas encore analysé : lancer l'analyse pour affiner le score de refonte.");
  }

  // ─── Réseaux sociaux ──────────────────────────────────────────────────────
  const nets = new Set(input.socialNetworks);
  const socialEvidence = input.sources.includes("osm") || (audit?.outcome === "ok");
  let social: number;
  if (nets.size === 0) {
    social = socialEvidence ? 60 : 35;
    if (socialEvidence) plus("no_social", "Aucun réseau social identifié dans les sources consultées");
    else limits.push("Réseaux sociaux non vérifiés (aucune source pertinente consultée).");
  } else if (nets.size === 1) {
    social = 35;
    plus("one_social", `Présence sociale limitée (${[...nets][0]} uniquement)`);
  } else {
    social = 12;
    info("social_present", `Présence sur ${nets.size} réseaux sociaux`);
  }
  if (input.visualSector && nets.size < 2) {
    social += 15;
    plus("visual_sector", "Secteur où l'image (photos, réalisations) pèse fortement dans le choix des clients");
  }

  // ─── Référencement ─────────────────────────────────────────────────────────
  let seo: number;
  if (audit && audit.outcome === "ok") {
    seo = 0;
    if (!audit.metaDescription) {
      seo += 30;
      plus("no_meta_description", "Pas de meta description");
    }
    if (!audit.title || audit.title.length < 15) {
      seo += 20;
      plus("weak_title", "Titre de page absent ou très court");
    }
    if (!audit.h1Count) {
      seo += 20;
      plus("no_h1", "Aucun titre principal (H1)");
    }
    if (audit.hasLocalInfo === false) {
      seo += 15;
      plus("no_local_info", "Ville ou code postal absents de la page d'accueil (référencement local)");
    }
    if (audit.responseMs != null && audit.responseMs > 3500) seo += 10;
    limits.push("Analyse SEO limitée à quelques indicateurs techniques : ce n'est pas un audit SEO complet.");
  } else if (input.websiteStatus === "none_found") {
    seo = 55;
    plus("local_visibility", "Visibilité locale à construire (référencement local, fiche d'établissement)");
  } else {
    seo = 25;
  }

  // ─── Communication globale et score final ─────────────────────────────────
  const webOpportunity = Math.max(siteCreation, redesign);
  const communication = clamp(webOpportunity * 0.45 + social * 0.35 + seo * 0.2);

  let contactability = 0;
  if (input.hasPhone) {
    contactability += 6;
    plus("phone", "Téléphone professionnel disponible");
  }
  if (input.hasEmail) {
    contactability += 4;
    plus("email", "E-mail professionnel disponible");
  }
  if (!input.hasPhone && !input.hasEmail) minus("no_contact", "Aucune coordonnée directe trouvée");

  let score = webOpportunity * 0.55 + clamp(social) * 0.2 + clamp(seo) * 0.15 + contactability;

  if (input.adminStatus === "active") {
    info("active", "Établissement actif selon le registre SIRENE");
  } else if (input.adminStatus === "closed") {
    score = 0;
    minus("closed", "Établissement fermé selon le registre SIRENE");
  } else {
    score -= 5;
    limits.push("État administratif inconnu (fiche non rapprochée du registre SIRENE).");
  }
  if (input.commercialOpposition) {
    minus("commercial_opposition", "Opposition à la prospection commerciale enregistrée au registre SIRENE");
  }

  return {
    score: clamp(score),
    subscores: {
      siteCreation: clamp(siteCreation),
      redesign: clamp(redesign),
      social: clamp(social),
      seo: clamp(seo),
      communication,
    },
    reasons,
    limits,
    version: SCORE_VERSION,
  };
}

export function scoreBand(score: number | null | undefined): "high" | "medium" | "low" | "none" {
  if (score == null) return "none";
  if (score >= 70) return "high";
  if (score >= 45) return "medium";
  return "low";
}
