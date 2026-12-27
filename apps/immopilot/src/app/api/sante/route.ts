/** État du service, sans aucun secret : consultable de l'extérieur. */
export const dynamic = "force-dynamic";
export async function GET() { return Response.json({ application: "ok" }, { headers: { "Cache-Control": "no-store" } }); }
