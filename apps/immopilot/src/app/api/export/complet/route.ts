import { getSession, type Session } from "@/lib/session";
import type { Database } from "@/lib/supabase/database.types";
import { parisDate } from "@/lib/format";
type T = keyof Database["public"]["Tables"];
const TABLES: T[] = ["organization_members", "teams", "property_statuses", "pipeline_stages", "document_requirements", "automation_rules", "contacts", "contact_roles", "buyer_criteria", "communications", "properties", "property_photos", "estimations", "mandates", "transactions", "transaction_parties", "appointments", "visits", "visit_reports", "tasks", "documents", "marketing_contents", "message_templates", "objectives", "activity_logs", "audit_logs"];
const KEY: Partial<Record<T, string[]>> = { organization_members: ["user_id"], automation_rules: ["rule"], contact_roles: ["contact_id", "role"], buyer_criteria: ["contact_id"], transaction_parties: ["transaction_id", "contact_id", "role"] }; // ordre total : aucune ligne perdue entre deux lots
export const maxDuration = 120;
async function* rows(s: Session, t: T) { for (let i = 0; ; i += 1000) { let q = s.db.from(t as "contacts").select("*").eq("organization_id", s.org); for (const k of KEY[t] ?? ["id"]) q = q.order(k); const r = await q.range(i, i + 999); if (r.error) throw new Error(`${t} : ${r.error.message}`); yield r.data; if (r.data.length < 1000) return; } }
/** Portabilité : toutes les données de l'espace, écrites au fil de la lecture. Administrateurs seulement, export journalisé. */
export async function GET() {
  const s = await getSession(); if (!s.caps.admin) return Response.json({ error: "Export réservé aux administrateurs." }, { status: 403 });
  const { data: org } = await s.db.from("organizations").select("*").eq("id", s.org).single(); const log = await s.db.rpc("log_export", { p_org: s.org, p_what: "complet", p_count: 0 }); if (log.error || !org) return Response.json({ error: "L’export n’a pas pu être préparé. Réessayez." }, { status: 500 });
  const enc = new TextEncoder(); const body = new ReadableStream({ async start(c) { const w = (x: string) => c.enqueue(enc.encode(x)); try {
    w(`{"exporte_le":${JSON.stringify(new Date().toISOString())},"espace":${JSON.stringify(org)}`); for (const t of TABLES) { w(`,\n"${t}":[`); let first = true; for await (const chunk of rows(s, t)) for (const r of chunk) { w((first ? "\n" : ",\n") + JSON.stringify(r)); first = false; } w("]"); } w("}\n"); c.close();
  } catch (e) { console.error("export", e); c.error(e); } } }); // une erreur interrompt le téléchargement : jamais de fichier tronqué présenté comme complet
  return new Response(body, { headers: { "Content-Type": "application/json; charset=utf-8", "Content-Disposition": `attachment; filename="pilot-immo-export-${parisDate()}.json"`, "Cache-Control": "no-store" } });
}
