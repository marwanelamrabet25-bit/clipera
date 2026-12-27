import type { NextRequest } from "next/server";
import { getMembers, getSession } from "@/lib/session";
import { listParams } from "@/lib/list-params";
import * as Q from "@/lib/queries";
import { CONTACT_ROLE, CONTACT_STATUS, MANDATE_STATUS, MANDATE_TYPE, PROPERTY_TYPE, label } from "@/lib/constants";
import { dateShort, parisDate } from "@/lib/format";

type Cell = string | number | null | undefined;
// Une cellule qui commence par = + - @ serait exécutée comme formule par un tableur : on la neutralise.
const cell = (v: Cell) => { if (v == null) return ""; if (typeof v === "number") return String(v).replace(".", ","); const s = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v; return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const day = (v: string | null) => (v ? dateShort(v) : "");

/** Export CSV (séparateur « ; », lisible par Excel) des lignes filtrées. Chaque export est inscrit au journal. */
export async function GET(req: NextRequest) {
  const s = await getSession(); const sp = Object.fromEntries(req.nextUrl.searchParams); const what = sp.liste;
  const who = new Map((await getMembers()).map((m) => [m.id, m.name])); const name = (id: string | null) => (id ? (who.get(id) ?? "") : "");
  const P = (f: string[]) => ({ ...listParams(sp, f), all: true }); let head: string[], rows: Cell[][];
  if (what === "clients") {
    head = ["Nom", "Prénom", "Société", "Type", "Statut", "Téléphone", "Email", "Adresse", "Code postal", "Ville", "Origine", "Responsable", "Dernier échange", "Créé le"];
    rows = (await Q.listContacts(s, P(["role", "statut", "responsable", "archives"]), await Q.retentionLimit(s, sp))).rows.map((c) => [c.last_name, c.first_name, c.company, c.contact_roles.map((r) => label(CONTACT_ROLE, r.role)).join(", "), label(CONTACT_STATUS, c.status), c.phone, c.email, c.address, c.postal_code, c.city, c.source, name(c.assigned_to), day(c.last_contact_at), day(c.created_at)]);
  } else if (what === "biens") {
    head = ["Référence", "Titre", "Type", "Statut", "Adresse", "Code postal", "Ville", "Prix", "Surface m²", "Terrain m²", "Pièces", "Chambres", "DPE", "Propriétaire", "Responsable", "Mis en vente le"];
    rows = (await Q.listProperties(s, P(["type", "statut", "categorie", "responsable", "prix", "surface", "archives"]))).rows.map((p) => [p.reference, p.title, label(PROPERTY_TYPE, p.type), p.property_statuses?.label, p.address, p.postal_code, p.city, p.price, p.surface, p.land_surface, p.rooms, p.bedrooms, p.dpe, p.owner?.display_name, name(p.assigned_to), day(p.listed_at)]);
  } else if (what === "registre" || what === "mandats") {
    const r = (await Q.listMandates(s, what === "registre" ? { ...listParams({ tri: "numero" }, []), all: true } : P(["statut", "type", "responsable"]), parisDate())).rows.filter((m) => what === "mandats" || m.number);
    head = ["N°", "Inscrit le", "Type", "Statut", "Mandant", "Adresse du mandant", "Nature du bien", "Situation du bien", "Signé le", "Échéance", "Prix", "Honoraires", "Clôturé le", "Responsable"];
    rows = r.map((m) => { const x = (m.register_snapshot ?? {}) as Record<string, string | null>; return [m.number, day(m.registered_at), label(MANDATE_TYPE, m.type), label(MANDATE_STATUS, m.status), x.mandant ?? m.contacts.display_name, x.adresse_mandant, label(PROPERTY_TYPE, x.nature ?? m.properties?.type), x.situation ?? m.properties?.city, day(m.signed_at), day(m.ends_at), m.price, m.fee_amount, day(m.closed_at), name(m.assigned_to)]; });
  } else if (what === "transactions") {
    head = ["Dossier", "Étape", "Bien", "Ville", "Vendeur", "Acquéreur", "Prix", "Offre", "Honoraires", "Offre le", "Compromis le", "Conditions suspensives", "Acte le", "Responsable"];
    rows = (await Q.listTransactions(s, P(["etape", "statut", "responsable"]))).rows.map((t) => { const who = (r: string) => t.transaction_parties.filter((x) => x.role === r).map((x) => x.contacts?.display_name).join(", "); return [t.title, t.pipeline_stages?.label, t.properties && (t.properties.title ?? label(PROPERTY_TYPE, t.properties.type)), t.properties?.city, who("vendeur"), who("acquereur"), t.price, t.offer_amount, t.fee_amount, day(t.offer_date), day(t.compromis_date), day(t.loan_deadline), day(t.deed_date), name(t.assigned_to)]; });
  } else return Response.json({ error: "Export inconnu" }, { status: 400 });
  const log = await s.db.rpc("log_export", { p_org: s.org, p_what: what, p_count: rows.length });
  if (log.error) return Response.json({ error: "L’export n’a pas pu être journalisé. Réessayez." }, { status: 403 });
  return new Response("\ufeff" + [head, ...rows].map((r) => r.map(cell).join(";")).join("\r\n"), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="pilot-immo-${what}-${parisDate()}.csv"`, "Cache-Control": "no-store" } });
}
