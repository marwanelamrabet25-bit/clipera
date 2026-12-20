import "server-only";

/**
 * Intégrations et état de santé (panneau Paramètres > Intégrations).
 * Les états viennent des appels réels enregistrés (provider_health) ; aucune clé n'est jamais renvoyée.
 */
import { z } from "zod";
import { AiError, aiStatus, generateStructured } from "@/server/ai/provider";
import { ProviderError, requestJson } from "@/server/providers/http";
import { geocodeAddress, searchCommunes } from "@/server/providers/geo";
import { overpassEndpoints } from "@/server/providers/overpass";
import { SIRENE_BASE } from "@/server/providers/sirene";
import type { IntegrationId, IntegrationInfo, IntegrationState, IntegrationStatus } from "@/domain/integrations";
import type { Db } from "@/server/supabase/server";

export type { IntegrationId, IntegrationInfo, IntegrationState, IntegrationStatus } from "@/domain/integrations";

const geoApi = () => (process.env.GEO_API_URL || "https://geo.api.gouv.fr").replace(/\/$/, "");
const geocoder = () => (process.env.GEOCODER_URL || "https://data.geopf.fr/geocodage").replace(/\/$/, "");

export function integrationCatalog(): IntegrationInfo[] {
  const ai = aiStatus();
  return [
    {
      id: "sirene",
      label: "Registre SIRENE (API Recherche d'entreprises)",
      role: "Source officielle : établissements, activité (NAF), adresse, situation administrative.",
      keyRequired: false,
      envVars: [],
      endpoint: SIRENE_BASE,
      terms: "Service public (DINUM), données SIRENE de l'INSEE sous Licence Ouverte. Environ 7 requêtes/s par adresse IP. Les établissements en diffusion partielle ou opposés à la prospection sont exclus.",
      setup: "Aucune clé nécessaire.",
    },
    {
      id: "osm",
      label: "OpenStreetMap (API Overpass)",
      role: "Commerces et activités cartographiés : coordonnées GPS, téléphone, site, réseaux sociaux quand ils sont renseignés.",
      keyRequired: false,
      envVars: ["OVERPASS_URL (facultatif)"],
      endpoint: overpassEndpoints().join(", "),
      terms: "Données © contributeurs OpenStreetMap, licence ODbL (attribution obligatoire). Instance publique partagée : requêtes espacées, jamais en parallèle.",
      setup: "Aucune clé nécessaire. Pour un usage intensif, utilisez votre propre instance Overpass via OVERPASS_URL.",
    },
    {
      id: "geo",
      label: "Découpage administratif (API Géo)",
      role: "Communes, codes postaux et départements pour la recherche par zone.",
      keyRequired: false,
      envVars: ["GEO_API_URL (facultatif)"],
      endpoint: geoApi(),
      terms: "Service public, Licence Ouverte.",
      setup: "Aucune clé nécessaire.",
    },
    {
      id: "geocoder",
      label: "Géocodage d'adresses (Géoplateforme IGN)",
      role: "Conversion d'une adresse en coordonnées pour la recherche par rayon.",
      keyRequired: false,
      envVars: ["GEOCODER_URL (facultatif)"],
      endpoint: geocoder(),
      terms: "Service public de l'IGN (successeur de l'API Adresse), Licence Ouverte.",
      setup: "Aucune clé nécessaire.",
    },
    {
      id: "website",
      label: "Analyse des sites officiels",
      role: "Vérification HTTP/HTTPS, titre, description, mobile, formulaire, coordonnées et réseaux sur le site de l'entreprise.",
      keyRequired: false,
      envVars: ["LEADS_USER_AGENT (facultatif)"],
      endpoint: "Sites des entreprises (3 pages maximum)",
      terms: "robots.txt respecté, aucune protection contournée, pas de scan agressif.",
      setup: "Aucune clé nécessaire.",
    },
    {
      id: "ai",
      label: "Assistant IA",
      role: "Analyses, besoins, angles d'approche, messages, résumés, recherche en langage naturel.",
      keyRequired: true,
      envVars: ["ANTHROPIC_API_KEY", "AI_PROVIDER (facultatif)", "AI_MODEL (facultatif)", "AI_EFFORT (facultatif)"],
      endpoint: ai.configured ? `${ai.provider} — ${ai.model}` : "Non configuré",
      terms: "Seuls des faits sur l'entreprise sont transmis (aucun numéro ni e-mail). Sans clé, les messages sont générés à partir de modèles.",
      setup:
        "Créez une clé API sur console.anthropic.com (Settings > API Keys), puis ajoutez ANTHROPIC_API_KEY dans les variables d'environnement du serveur (Vercel : Project > Settings > Environment Variables) et redéployez. Pour un autre fournisseur : AI_PROVIDER=openai ou openai-compatible, AI_API_KEY, AI_MODEL (et AI_BASE_URL).",
    },
  ];
}


export async function integrationStates(db: Db): Promise<IntegrationState[]> {
  const { data } = await db.from("provider_health").select("*");
  const byId = new Map((data ?? []).map((h) => [h.provider, h]));
  const today = new Date().toISOString().slice(0, 10);
  const ai = aiStatus();
  return integrationCatalog().map((info) => {
    const h = byId.get(info.id);
    let status: IntegrationStatus;
    if (info.id === "ai" && !ai.configured) status = "not_configured";
    else if (h?.quota_reset_at && new Date(h.quota_reset_at) > new Date()) status = "quota";
    else if (h?.last_error_at && (!h.last_success_at || h.last_error_at > h.last_success_at) && h.consecutive_failures > 0) status = "error";
    else if (h?.last_success_at) status = "connected";
    else status = info.id === "website" ? "available" : "never_used";
    return {
      ...info,
      status,
      lastSuccessAt: h?.last_success_at ?? null,
      lastErrorAt: h?.last_error_at ?? null,
      lastErrorMessage: h?.last_error_message ?? null,
      callsToday: h && h.calls_day === today ? h.calls_today : 0,
      quotaResetAt: h?.quota_reset_at ?? null,
    };
  });
}

/** Test de connexion minimal (une seule petite requête, déclenché par l'utilisateur). */
export async function testIntegration(db: Db, id: IntegrationId): Promise<{ ok: boolean; message: string; latencyMs: number }> {
  const started = Date.now();
  try {
    switch (id) {
      case "sirene":
        await requestJson(`${SIRENE_BASE}/search?q=mairie&page=1&per_page=1`, { provider: "sirene", timeoutMs: 10000, retries: 0 });
        break;
      case "osm": {
        const endpoint = overpassEndpoints()[0]!;
        await requestJson(endpoint, {
          provider: "osm",
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8" },
          body: `data=${encodeURIComponent("[out:json][timeout:10];node(1);out ids;")}`,
          timeoutMs: 15000,
          retries: 0,
        });
        break;
      }
      case "geo": {
        const r = await searchCommunes("75001");
        if (!r.length) throw new Error("Réponse vide");
        break;
      }
      case "geocoder": {
        const r = await geocodeAddress("20 avenue de Ségur Paris", 1);
        if (!r.length) throw new Error("Réponse vide");
        break;
      }
      case "website":
        return { ok: true, message: "Module local : aucune connexion externe à tester.", latencyMs: 0 };
      case "ai": {
        if (!aiStatus().configured) return { ok: false, message: "Non configuré : ajoutez ANTHROPIC_API_KEY (voir les instructions).", latencyMs: 0 };
        await generateStructured(z.object({ ok: z.boolean() }), { system: "Réponds uniquement avec ok = true.", prompt: "Test de connexion.", maxTokens: 2000 });
        break;
      }
    }
    const latencyMs = Date.now() - started;
    await db.rpc("record_provider_call", { p_provider: id, p_ok: true });
    return { ok: true, message: `Connexion réussie (${latencyMs} ms).`, latencyMs };
  } catch (e) {
    const message = e instanceof AiError || e instanceof ProviderError ? e.message : "Réponse inattendue du service.";
    const code = e instanceof AiError ? `ai_${e.code}` : e instanceof ProviderError ? e.code : "unexpected";
    await db.rpc("record_provider_call", { p_provider: id, p_ok: false, p_error_code: code, p_error_message: message.slice(0, 300) });
    return { ok: false, message, latencyMs: Date.now() - started };
  }
}
