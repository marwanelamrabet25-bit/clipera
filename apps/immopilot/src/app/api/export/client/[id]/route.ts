import { z } from "zod";
import { getSession } from "@/lib/session";
import { parisDate } from "@/lib/format";
/** Droit d'accès (RGPD, article 15) : tout ce que l'espace contient sur une personne. */
export async function GET(_r: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const s = await getSession(); if (!z.guid().safeParse(id).success) return Response.json({ error: "Fiche introuvable" }, { status: 404 });
  const { data: c } = await s.db.from("contacts").select("*, contact_roles(role), buyer_criteria(*)").eq("id", id).eq("organization_id", s.org).maybeSingle(); if (!c) return Response.json({ error: "Fiche introuvable" }, { status: 404 });
  const q = [s.db.from("communications").select("channel, direction, body, occurred_at").eq("contact_id", id), s.db.from("appointments").select("type, title, starts_at, ends_at, status, location, notes").eq("contact_id", id), s.db.from("visits").select("scheduled_at, status, properties(reference, title, city), visit_reports(*)").eq("contact_id", id), s.db.from("tasks").select("title, description, due_date, status").eq("contact_id", id), s.db.from("documents").select("name, category, created_at").eq("contact_id", id), s.db.from("mandates").select("number, type, status, signed_at, ends_at").eq("contact_id", id), s.db.from("transaction_parties").select("role, transactions(title, status)").eq("contact_id", id), s.db.from("activity_logs").select("kind, summary, details, occurred_at").eq("contact_id", id)] as const;
  const r = await Promise.all(q); const bad = r.find((x) => x.error); if (bad) { console.error("export client", bad.error); return Response.json({ error: "L’export n’a pas pu être préparé. Réessayez." }, { status: 500 }); }
  const log = await s.db.rpc("log_export", { p_org: s.org, p_what: "client", p_count: 1 }); if (log.error) return Response.json({ error: "L’export n’a pas pu être journalisé. Réessayez." }, { status: 500 });
  const [echanges, rendez_vous, visites, taches, documents, mandats, transactions, historique] = r.map((x) => x.data); const { search_text: _a, sort_name: _b, ...personne } = c as Record<string, unknown>;
  return new Response(JSON.stringify({ exporte_le: new Date().toISOString(), responsable_du_traitement: s.orgName, personne, echanges, rendez_vous, visites, taches, documents, mandats, transactions, historique }, null, 2), { headers: { "Content-Type": "application/json; charset=utf-8", "Content-Disposition": `attachment; filename="donnees-client-${parisDate()}.json"`, "Cache-Control": "no-store" } });
}
