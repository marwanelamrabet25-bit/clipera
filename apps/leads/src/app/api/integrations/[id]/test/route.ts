import { ApiError, route } from "@/server/api";
import { testIntegration, type IntegrationId } from "@/server/integrations";

export const maxDuration = 60;

const IDS: IntegrationId[] = ["sirene", "osm", "geo", "geocoder", "website", "ai"];

export const POST = route<RouteContext<"/api/integrations/[id]/test">>(async (_req, { supabase }, ctx) => {
  const { id } = await ctx.params;
  const known = IDS.find((x) => x === id);
  if (!known) throw new ApiError(404, "not_found", "Intégration inconnue.");
  return testIntegration(supabase, known);
});
