import { createHash, randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { CHEMIN, LIEUX, NAVIGATEUR } from "@/lib/mesure/evenements";
import { ROBOT } from "@/lib/mesure/experience";
import { adminClient } from "@/lib/supabase/server";

const CORPS = z.object({ evenement: z.enum(NAVIGATEUR), visite: z.uuid(), chemin: z.string().regex(CHEMIN), lieu: z.enum(LIEUX).optional(), formule: z.enum(["mensuel", "annuel"]).optional(), variante: z.string().regex(/^[a-z0-9-]{1,40}$/).nullish() });
const vide = (status = 204) => new NextResponse(null, { status, headers: { "Cache-Control": "no-store" } });

/** Frein : soixante événements par minute et par réseau. Seule une empreinte salée au hasard reste en mémoire, le temps de compter : l'adresse n'est ni gardée ni enregistrée. */
let minute = 0; const compteurs = new Map<string, number>(), SEL = randomUUID();
function tropVite(req: NextRequest) {
  const m = Math.floor(Date.now() / 6e4); if (m !== minute) { minute = m; compteurs.clear(); }
  const cle = createHash("sha256").update(SEL + (req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "")).digest("base64"), n = (compteurs.get(cle) ?? 0) + 1; compteurs.set(cle, n); return n > 60 || compteurs.size > 5000;
}
/** Mesure de l'audience du site public. Ni cookie, ni adresse IP, ni navigateur, ni provenance : seulement ce que décrit le schéma ci-dessus. */
export async function POST(req: NextRequest) {
  const h = req.headers; const origine = h.get("sec-fetch-site");
  if (h.get("dnt") === "1" || h.get("sec-gpc") === "1" || ROBOT.test(h.get("user-agent") ?? "robot") || (origine && origine !== "same-origin") || tropVite(req)) return vide();
  const texte = await req.text(); if (texte.length > 600) return vide(413);
  let lu: unknown; try { lu = JSON.parse(texte); } catch { return vide(400); }
  const p = CORPS.safeParse(lu); if (!p.success) return vide(400);
  const db = adminClient(); if (!db) return vide(); const e = p.data;
  const { error } = await db.from("events").insert({ event: e.evenement, visit: e.visite, path: e.chemin, place: e.lieu ?? null, plan: e.formule ?? null, variant: e.variante ?? null });
  if (error) console.error("mesure", error.code);
  return vide();
}
