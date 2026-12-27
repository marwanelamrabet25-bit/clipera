import { timingSafeEqual } from "node:crypto";
import { passageQuotidien } from "@/lib/abonnement/synchro";

export const maxDuration = 60;
/** Lancé chaque jour par Vercel (vercel.json), avec la clé CRON_SECRET. */
export async function GET(req: Request) {
  const attendu = Buffer.from(`Bearer ${process.env.CRON_SECRET ?? ""}`), recu = Buffer.from(req.headers.get("authorization") ?? "");
  if (!process.env.CRON_SECRET || attendu.length !== recu.length || !timingSafeEqual(attendu, recu)) return new Response(null, { status: 401 });
  const r = await passageQuotidien(); return Response.json(r, { status: r.erreurs ? 500 : 200 });
}
