import { voiceStatus } from "@/lib/ai/voice";
export const dynamic = "force-dynamic";
/** Contrôle public de la mise en ligne : un mot d'état, aucune donnée ni aucun détail de configuration. */
export async function GET() { return Response.json({ application: "ok", dictee: await voiceStatus() }, { headers: { "Cache-Control": "no-store" } }); }
