import "server-only";
import type { z } from "zod";
import { UserError, affected, must } from "./action";
import type { Session } from "./session";
import * as S from "./schemas";
import { parisToUtc, time, dateMid } from "./format";
import { APPOINTMENT_TYPE, PROPERTY_TYPE } from "./constants";
import type { Json, TablesUpdate } from "./supabase/database.types";

// Services métier : la seule porte d'écriture, commune aux écrans et à l'assistant. Toutes les requêtes portent la session (RLS).
type In<T extends z.ZodType> = z.output<T>;
const orMe = (s: Session, v: string | null) => v ?? s.uid;

// ───────── Clients ─────────
export async function saveContact(s: Session, id: string | null, v: In<typeof S.contactSchema>, o: { force?: boolean } = {}) {
  if (!o.force) {
    const dup = must(await s.db.rpc("find_duplicate_contacts", { p_org: s.org, p_first: v.first_name ?? "", p_last: v.last_name ?? "", p_email: v.email ?? "", p_phone: v.phone ?? "", p_exclude: id ?? undefined }));
    const relevant = id ? dup.filter((d) => d.reason !== "même nom") : dup;
    if (relevant.length) throw new UserError(`Une fiche existe peut-être déjà : ${relevant.map((d) => `${d.display_name}${d.city ? ` (${d.city})` : ""}, ${d.reason}`).join(" ; ")}.`, id ? "Enregistrer quand même" : "Créer quand même");
  }
  const { roles, budget_max, property_types, cities, ...c } = v;
  const criteria = !id && (budget_max || property_types.length || cities.length) ? { budget_max, property_types, cities } : null;
  const r = criteria && !roles.some((x) => x === "acheteur" || x === "acquereur") ? [...roles, "acheteur"] : roles;
  return must(await s.db.rpc("save_contact", { p_org: s.org, p_id: id as unknown as string, p_contact: { ...c, assigned_to: id ? c.assigned_to : orMe(s, c.assigned_to) }, p_roles: r, p_criteria: criteria as Json }));
}
export const CONTACT_PATCH = ["phone", "phone_alt", "email", "address", "postal_code", "city", "status", "contact_preference", "notes", "assigned_to"] as const;
export async function patchContact(s: Session, id: string, patch: TablesUpdate<"contacts">) {
  return affected(await s.db.from("contacts").update(patch).eq("id", id).eq("organization_id", s.org).select("id"));
}
export async function saveCriteria(s: Session, contactId: string, v: In<typeof S.criteriaSchema>) {
  const { criteria_notes, ...k } = v;
  const row = { ...k, notes: criteria_notes, contact_id: contactId, organization_id: s.org };
  must(await s.db.from("buyer_criteria").upsert(row, { onConflict: "contact_id" }).select("contact_id"));
  must(await s.db.from("contact_roles").upsert({ organization_id: s.org, contact_id: contactId, role: "acheteur" }, { onConflict: "contact_id,role", ignoreDuplicates: true }).select("role"));
}
export async function addCommunication(s: Session, v: In<typeof S.communicationSchema>) {
  const { occurred_date, occurred_time, ...c } = v;
  const at = occurred_date ? parisToUtc(occurred_date, occurred_time ?? "12:00") : new Date();
  if (at.getTime() > Date.now() + 60_000) throw new UserError("Un échange ne peut pas être daté dans le futur. Créez plutôt une tâche ou un rendez-vous.");
  return must(await s.db.from("communications").insert({ ...c, direction: c.channel === "note" ? "interne" : c.direction, occurred_at: at.toISOString(), organization_id: s.org }).select("id").single()).id;
}

// ───────── Biens ─────────
export async function saveProperty(s: Session, id: string | null, v: In<typeof S.propertySchema>) {
  const { reference, status_id, ...p } = v;
  if (id) return affected(await s.db.from("properties").update({ ...p, ...(reference ? { reference } : {}), ...(status_id ? { status_id } : {}) }).eq("id", id).eq("organization_id", s.org).select("id")).id;
  const st = status_id ?? must(await s.db.from("property_statuses").select("id").eq("organization_id", s.org).order("position").limit(1).single()).id;
  for (let i = 0; ; i++) {
    const ref = reference ?? must(await s.db.rpc("next_property_reference", { p_org: s.org }));
    const r = await s.db.from("properties").insert({ ...p, reference: ref, status_id: st, assigned_to: orMe(s, p.assigned_to), organization_id: s.org }).select("id").single();
    if (r.error?.code === "23505" && !reference && i < 4) continue; // deux créations simultanées : numéro suivant
    return must(r).id;
  }
}
export const PROPERTY_PATCH = ["price", "status_id", "surface", "land_surface", "rooms", "bedrooms", "description", "features", "owner_id"] as const;
export async function patchProperty(s: Session, id: string, patch: TablesUpdate<"properties">) {
  return affected(await s.db.from("properties").update(patch).eq("id", id).eq("organization_id", s.org).select("id"));
}

// ───────── Mandats & estimations ─────────
export async function saveMandate(s: Session, id: string | null, v: In<typeof S.mandateSchema>) {
  if (id) {
    const cur = must(await s.db.from("mandates").select("number").eq("id", id).eq("organization_id", s.org).single());
    const { type: _t, property_id: _p, contact_id: _c, signed_at: _s, ...editable } = v;
    return affected(await s.db.from("mandates").update(cur.number ? editable : v).eq("id", id).select("id")).id;
  }
  return must(await s.db.from("mandates").insert({ ...v, assigned_to: orMe(s, v.assigned_to), organization_id: s.org }).select("id").single()).id;
}

// ───────── Transactions ─────────
export async function saveTransaction(s: Session, id: string | null, v: In<typeof S.transactionSchema>) {
  const { buyer_id, seller_id, title, ...t } = v;
  let name = title;
  if (!name) {
    if (!t.property_id) throw new UserError("Donnez un nom au dossier, ou choisissez un bien.");
    const p = must(await s.db.from("properties").select("type, city").eq("id", t.property_id).single());
    name = `Vente ${PROPERTY_TYPE[p.type as keyof typeof PROPERTY_TYPE].toLowerCase()} ${p.city}`;
  }
  const parties = id ? null : [buyer_id && { contact_id: buyer_id, role: "acquereur" }, seller_id && { contact_id: seller_id, role: "vendeur" }].filter(Boolean);
  return must(await s.db.rpc("save_transaction", { p_org: s.org, p_id: id as unknown as string, p_transaction: { ...t, title: name, assigned_to: id ? t.assigned_to : orMe(s, t.assigned_to) }, p_parties: parties as Json }));
}

// ───────── Agenda ─────────
export async function saveAppointment(s: Session, id: string | null, v: In<typeof S.appointmentSchema>, o: { force?: boolean } = {}) {
  const start = parisToUtc(v.date, v.start), end = new Date(start.getTime() + v.duration * 60_000);
  const who = orMe(s, v.assigned_to);
  if (!o.force) await checkConflict(s, who, start, end, id);
  let title = v.title;
  if (!title) {
    const [c, p] = await Promise.all([
      v.contact_id ? s.db.from("contacts").select("display_name").eq("id", v.contact_id).maybeSingle() : null,
      v.property_id ? s.db.from("properties").select("type, city").eq("id", v.property_id).maybeSingle() : null,
    ]);
    title = [APPOINTMENT_TYPE[v.type], c?.data?.display_name, p?.data && `${PROPERTY_TYPE[p.data.type as keyof typeof PROPERTY_TYPE]} ${p.data.city}`].filter(Boolean).join(" · ").slice(0, 160);
  }
  const row = { type: v.type, title, starts_at: start.toISOString(), ends_at: end.toISOString(), location: v.location, notes: v.notes, assigned_to: who, contact_id: v.contact_id, property_id: v.property_id, transaction_id: v.transaction_id, reminder_minutes: v.reminder_minutes };
  if (id) return affected(await s.db.from("appointments").update(row).eq("id", id).eq("organization_id", s.org).select("id")).id;
  return must(await s.db.from("appointments").insert({ ...row, organization_id: s.org }).select("id").single()).id;
}
export async function checkConflict(s: Session, who: string, start: Date, end: Date, exclude: string | null) {
  const c = must(await s.db.rpc("appointment_conflicts", { p_org: s.org, p_user: who, p_start: start.toISOString(), p_end: end.toISOString(), p_exclude: exclude ?? undefined }));
  if (c.length) throw new UserError(`Ce créneau chevauche « ${c[0].title} » (${dateMid(c[0].starts_at)}, ${time(c[0].starts_at)} à ${time(c[0].ends_at)}).`, "Enregistrer quand même");
}

// ───────── Visites & tâches ─────────
export async function saveVisitReport(s: Session, v: In<typeof S.visitReportSchema>) {
  const { visit_id, ...r } = v;
  const visit = must(await s.db.from("visits").select("id, status").eq("id", visit_id).eq("organization_id", s.org).single());
  if (visit.status === "annulee") throw new UserError("Cette visite a été annulée.");
  return must(await s.db.from("visit_reports").upsert({ ...r, visit_id, organization_id: s.org }, { onConflict: "visit_id" }).select("id").single()).id;
}
export async function saveTask(s: Session, id: string | null, v: In<typeof S.taskSchema>) {
  if (id) return affected(await s.db.from("tasks").update(v).eq("id", id).eq("organization_id", s.org).select("id")).id;
  return must(await s.db.from("tasks").insert({ ...v, assigned_to: orMe(s, v.assigned_to), organization_id: s.org }).select("id").single()).id;
}
export async function setTaskStatus(s: Session, ids: string[], status: "a_faire" | "terminee" | "annulee") {
  return must(await s.db.from("tasks").update({ status }).in("id", ids).eq("organization_id", s.org).select("id")).length;
}
