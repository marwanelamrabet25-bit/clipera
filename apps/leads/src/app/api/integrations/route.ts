import { route } from "@/server/api";
import { integrationStates } from "@/server/integrations";

export const GET = route(async (_req, { supabase }) => ({ integrations: await integrationStates(supabase) }));
