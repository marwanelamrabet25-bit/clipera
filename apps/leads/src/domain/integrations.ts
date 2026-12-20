/** Types des intégrations (partagés serveur / interface ; aucune valeur de clé n'y figure jamais). */
export type IntegrationId = "sirene" | "osm" | "geo" | "geocoder" | "website" | "ai";
export type IntegrationStatus = "connected" | "not_configured" | "error" | "quota" | "never_used" | "available";

export type IntegrationInfo = {
  id: IntegrationId;
  label: string;
  role: string;
  keyRequired: boolean;
  envVars: string[];
  endpoint: string;
  terms: string;
  setup: string;
};

export type IntegrationState = IntegrationInfo & {
  status: IntegrationStatus;
  lastSuccessAt: string | null;
  lastErrorAt: string | null;
  lastErrorMessage: string | null;
  callsToday: number;
  quotaResetAt: string | null;
};
