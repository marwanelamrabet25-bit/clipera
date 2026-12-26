"use server";
import { z } from "zod";
import { act, affected, must, UserError, type Result } from "@/lib/action";
import * as S from "@/lib/schemas";
import * as svc from "@/lib/services";
import { getSession } from "@/lib/session";
import { eur, m2, parisDate, parisTime, parisToUtc } from "@/lib/format";
import { MANDATE_STATUS, PROPERTY_TYPE } from "@/lib/constants";

type Opt = { force?: boolean };
const ids = z.array(z.guid()).min(1).max(200);
const one = z.guid();
const optsOf = (o?: Opt) => ({ force: o?.force === true });
const idOf = (id: string | null) => (id == null ? null : one.parse(id));

export async function saveContact(id: string | null, raw: unknown, o?: Opt): Promise<Result> { return act(S.contactSchema, raw, async (v, s) => ({ ok: true, id: await svc.saveContact(s, idOf(id), v, optsOf(o)) })); }
export async function saveCriteria(contactId: string, raw: unknown): Promise<Result> { return act(S.criteriaSchema, raw, async (v, s) => { await svc.saveCriteria(s, one.parse(contactId), v); }); }
export async function addCommunication(_id: string | null, raw: unknown): Promise<Result> { return act(S.communicationSchema, raw, async (v, s) => ({ ok: true, id: await svc.addCommunication(s, v) })); }
export async function saveProperty(id: string | null, raw: unknown): Promise<Result> { return act(S.propertySchema, raw, async (v, s) => ({ ok: true, id: await svc.saveProperty(s, idOf(id), v) })); }
export async function saveMandate(id: string | null, raw: unknown): Promise<Result> { return act(S.mandateSchema, raw, async (v, s) => ({ ok: true, id: await svc.saveMandate(s, idOf(id), v) })); }
export async function saveTransaction(id: string | null, raw: unknown): Promise<Result> { return act(S.transactionSchema, raw, async (v, s) => ({ ok: true, id: await svc.saveTransaction(s, idOf(id), v) })); }
export async function saveAppointment(id: string | null, raw: unknown, o?: Opt): Promise<Result> { return act(S.appointmentSchema, raw, async (v, s) => ({ ok: true, id: await svc.saveAppointment(s, idOf(id), v, optsOf(o)) })); }
export async function saveTask(id: string | null, raw: unknown): Promise<Result> { return act(S.taskSchema, raw, async (v, s) => ({ ok: true, id: await svc.saveTask(s, idOf(id), v) })); }
export async function saveVisitReport(raw: unknown, followUp?: { title: string; due_date: string; contact_id: string | null; property_id: string | null } | null): Promise<Result> {
  return act(S.visitReportSchema, raw, async (v, s) => {
    const id = await svc.saveVisitReport(s, v);
    if (followUp?.due_date) await svc.saveTask(s, null, S.taskSchema.parse({ ...followUp, kind: "relance", priority: "haute" }));
    return { ok: true, id };
  });
}

// ───────── Archivage, suppression, statuts ─────────
export async function archiveContacts(list: string[], archived: boolean): Promise<Result> {
  return act(ids, list, async (v, s) => { must(await s.db.from("contacts").update({ archived_at: archived ? new Date().toISOString() : null }).in("id", v).eq("organization_id", s.org).select("id")); });
}
export async function bulkContacts(list: string[], patch: { assigned_to?: string; status?: string }): Promise<Result> {
  return act(z.object({ ids, assigned_to: z.guid().optional(), status: z.enum(["nouveau", "actif", "en_attente", "inactif"]).optional() }), { ids: list, ...patch }, async ({ ids: v, ...p }, s) => { must(await s.db.from("contacts").update(p).in("id", v).eq("organization_id", s.org).select("id")); });
}
export async function eraseContact(id: string): Promise<Result<"supprime" | "anonymise">> {
  return act(one, id, async (v, s) => {
    const docs = must(await s.db.from("documents").select("id, storage_path").eq("contact_id", v).is("mandate_id", null).is("transaction_id", null));
    const r = must(await s.db.rpc("erase_contact", { p_contact: v })) as "supprime" | "anonymise";
    if (docs.length) { await s.db.storage.from("documents").remove(docs.map((d) => d.storage_path)); await s.db.from("documents").delete().in("id", docs.map((d) => d.id)); }
    return { ok: true, data: r };
  });
}
export async function archiveProperties(list: string[], archived: boolean): Promise<Result> {
  return act(ids, list, async (v, s) => { affected(await s.db.from("properties").update({ archived_at: archived ? new Date().toISOString() : null }).in("id", v).eq("organization_id", s.org).select("id")); });
}
export async function setPropertyStatus(list: string[], statusId: string): Promise<Result> {
  return act(z.object({ ids, st: one }), { ids: list, st: statusId }, async (v, s) => { affected(await s.db.from("properties").update({ status_id: v.st }).in("id", v.ids).eq("organization_id", s.org).select("id")); });
}
export async function deleteProperty(id: string): Promise<Result> {
  return act(one, id, async (v, s) => {
    const photos = must(await s.db.from("property_photos").select("storage_path").eq("property_id", v));
    affected(await s.db.from("properties").delete().eq("id", v).select("id"));
    if (photos.length) await s.db.storage.from("photos").remove(photos.map((p) => p.storage_path));
  });
}
export async function registerMandate(id: string): Promise<Result> {
  return act(one, id, async (v, s) => { const m = affected(await s.db.from("mandates").update({ status: "actif" }).eq("id", v).eq("status", "brouillon").select("number")); return { ok: true, message: `Mandat n° ${m.number} inscrit au registre` }; });
}
export async function closeMandate(id: string, status: "vendu" | "resilie", reason?: string): Promise<Result> {
  return act(z.object({ id: one, status: z.enum(["vendu", "resilie"]), reason: z.string().max(500).optional() }), { id, status, reason }, async (v, s) => { affected(await s.db.from("mandates").update({ status: v.status, closed_at: parisDate(), close_reason: v.reason || null }).eq("id", v.id).eq("status", "actif").select("id")); });
}
export async function moveTransaction(id: string, stageId: string): Promise<Result> {
  return act(z.object({ id: one, st: one }), { id, st: stageId }, async (v, s) => { affected(await s.db.from("transactions").update({ stage_id: v.st }).eq("id", v.id).eq("organization_id", s.org).select("id")); });
}
export async function saveParties(id: string, parties: unknown): Promise<Result> {
  return act(z.object({ id: one, parties: z.array(S.partySchema).max(20) }), { id, parties }, async (v, s) => {
    const cur = must(await s.db.from("transaction_parties").select("contact_id, role").eq("transaction_id", v.id));
    const key = (p: { contact_id: string; role: string }) => `${p.contact_id}:${p.role}`; const want = new Set(v.parties.map(key));
    const add = v.parties.filter((p) => !cur.some((c) => key(c) === key(p)));
    if (add.length) must(await s.db.from("transaction_parties").insert(add.map((p) => ({ ...p, transaction_id: v.id, organization_id: s.org }))).select("role"));
    for (const c of cur.filter((x) => !want.has(key(x)))) affected(await s.db.from("transaction_parties").delete().eq("transaction_id", v.id).eq("contact_id", c.contact_id).eq("role", c.role).select("role"));
  });
}
const DELETABLE = ["transactions", "appointments", "tasks", "mandates", "estimations", "marketing_contents", "message_templates"] as const;
export async function deleteRecord(table: (typeof DELETABLE)[number], id: string): Promise<Result> {
  return act(z.object({ table: z.enum(DELETABLE), id: one }), { table, id }, async (v, s) => { affected(await s.db.from(v.table).delete().eq("id", v.id).select("id")); });
}
export async function setAppointmentStatus(id: string, status: "planifie" | "confirme" | "termine" | "annule"): Promise<Result> {
  return act(z.object({ id: one, status: z.enum(["planifie", "confirme", "termine", "annule"]) }), { id, status }, async (v, s) => { affected(await s.db.from("appointments").update({ status: v.status }).eq("id", v.id).eq("organization_id", s.org).select("id")); });
}
export async function moveAppointment(id: string, date: string, start: string, durationMin: number, o?: Opt): Promise<Result> {
  return act(z.object({ id: one, date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), start: z.string().regex(/^\d{2}:\d{2}$/), d: z.number().int().min(5).max(1440) }), { id, date, start, d: durationMin }, async (v, s) => {
    const a = must(await s.db.from("appointments").select("assigned_to").eq("id", v.id).eq("organization_id", s.org).single());
    const from = parisToUtc(v.date, v.start), to = new Date(from.getTime() + v.d * 60_000);
    if (a.assigned_to && !optsOf(o).force) await svc.checkConflict(s, a.assigned_to, from, to, v.id);
    affected(await s.db.from("appointments").update({ starts_at: from.toISOString(), ends_at: to.toISOString() }).eq("id", v.id).select("id"));
  });
}
export async function startVisit(id: string): Promise<Result> {
  return act(one, id, async (v, s) => { affected(await s.db.from("visits").update({ status: "en_cours", started_at: new Date().toISOString() }).eq("id", v).in("status", ["planifiee", "en_cours"]).select("id")); });
}
export async function setTasksStatus(list: string[], status: "a_faire" | "terminee" | "annulee"): Promise<Result> { return act(ids, list, async (v, s) => { if (!(await svc.setTaskStatus(s, v, status))) throw new UserError("Cette tâche n’existe plus."); }); }
export async function postponeTask(id: string, due: string): Promise<Result> { return act(z.object({ id: one, due: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }), { id, due }, async (v, s) => { affected(await s.db.from("tasks").update({ due_date: v.due }).eq("id", v.id).eq("organization_id", s.org).select("id")); }); }

// ───────── Estimations ─────────
export async function saveEstimation(id: string | null, raw: unknown): Promise<Result> {
  return act(S.estimationSchema, raw, async (v, s) => {
    if (id) { const { property_id: _p, ...e } = v; return { ok: true, id: affected(await s.db.from("estimations").update({ ...e, status: "preparation", validated_at: null, validated_by: null }).eq("id", id).eq("organization_id", s.org).select("id")).id }; }
    return { ok: true, id: must(await s.db.from("estimations").insert({ ...v, assigned_to: v.assigned_to ?? s.uid, organization_id: s.org }).select("id").single()).id };
  });
}
export async function setEstimationStatus(id: string, status: "validee" | "remise"): Promise<Result> {
  return act(z.object({ id: one, status: z.enum(["validee", "remise"]) }), { id, status }, async (v, s) => {
    const e = must(await s.db.from("estimations").select("price_advised, status").eq("id", v.id).eq("organization_id", s.org).single());
    if (!e.price_advised) throw new UserError("Indiquez d’abord le prix conseillé.");
    affected(await s.db.from("estimations").update(v.status === "validee" ? { status: "validee", validated_by: s.uid, validated_at: new Date().toISOString() } : { status: "remise" }).eq("id", v.id).select("id"));
  });
}

// ───────── Photos & documents (fichiers déjà envoyés par le navigateur, sous RLS) ─────────
export async function addPhotos(propertyId: string, paths: string[]): Promise<Result> {
  return act(z.object({ p: one, paths: z.array(z.string().max(300)).min(1).max(40) }), { p: propertyId, paths }, async (v, s) => {
    if (v.paths.some((x) => !x.startsWith(`${s.org}/${v.p}/`))) throw new UserError("Emplacement de fichier invalide.");
    const last = must(await s.db.from("property_photos").select("position").eq("property_id", v.p).order("position", { ascending: false }).limit(1));
    must(await s.db.from("property_photos").insert(v.paths.map((storage_path, i) => ({ storage_path, property_id: v.p, organization_id: s.org, position: (last[0]?.position ?? 0) + i + 1 }))).select("id"));
  });
}
export async function reorderPhotos(propertyId: string, order: string[]): Promise<Result> { return act(z.object({ p: one, ids }), { p: propertyId, ids: order }, async (v, s) => { const r = await s.db.rpc("reorder_photos", { p_property: v.p, p_ids: v.ids }); if (r.error) must(r); }); }
export async function deletePhoto(id: string): Promise<Result> {
  return act(one, id, async (v, s) => { const p = affected(await s.db.from("property_photos").delete().eq("id", v).select("storage_path")); await s.db.storage.from("photos").remove([p.storage_path]); });
}
export async function addDocument(raw: unknown, file: { path: string; mime: string; size: number }): Promise<Result> {
  return act(S.documentSchema, raw, async (v, s) => {
    const f = z.object({ path: z.string().startsWith(`${s.org}/`).max(300), mime: z.string().max(120), size: z.number().int().min(0).max(26_214_400) }).parse(file);
    const info = await s.db.storage.from("documents").info(f.path);
    if (info.error) throw new UserError("Le fichier n’est pas arrivé jusqu’au serveur. Réessayez.");
    return { ok: true, id: must(await s.db.from("documents").insert({ ...v, storage_path: f.path, mime_type: f.mime, size_bytes: info.data.size ?? f.size, organization_id: s.org }).select("id").single()).id };
  });
}
export async function updateDocument(id: string | null, raw: unknown): Promise<Result> { return act(S.documentSchema, raw, async (v, s) => ({ ok: true, id: affected(await s.db.from("documents").update(v).eq("id", one.parse(id)).select("id")).id })); }
export async function deleteDocument(id: string): Promise<Result> {
  return act(one, id, async (v, s) => { const d = affected(await s.db.from("documents").delete().eq("id", v).select("storage_path")); await s.db.storage.from("documents").remove([d.storage_path]); });
}
export async function documentUrl(id: string, download = false): Promise<Result<{ url: string; mime: string; name: string }>> {
  const s = await getSession();
  const { data: d } = await s.db.from("documents").select("storage_path, name, mime_type").eq("id", one.parse(id)).maybeSingle();
  if (!d) return { ok: false, error: "Ce document n’existe plus, ou vous n’y avez pas accès." };
  const { data } = await s.db.storage.from("documents").createSignedUrl(d.storage_path, 300, download ? { download: d.name } : undefined);
  return data ? { ok: true, data: { url: data.signedUrl, mime: d.mime_type, name: d.name } } : { ok: false, error: "Le fichier est introuvable." };
}

// ───────── Marketing ─────────
export async function saveMarketing(id: string | null, raw: unknown): Promise<Result> {
  return act(S.marketingSchema, raw, async (v, s) => {
    if (id) return { ok: true, id: affected(await s.db.from("marketing_contents").update({ title: v.title, body: v.body, status: "brouillon", validated_at: null, validated_by: null }).eq("id", id).select("id")).id };
    return { ok: true, id: must(await s.db.from("marketing_contents").insert({ ...v, organization_id: s.org }).select("id").single()).id };
  });
}
export async function validateMarketing(id: string): Promise<Result> { return act(one, id, async (v, s) => { affected(await s.db.from("marketing_contents").update({ status: "valide", validated_at: new Date().toISOString(), validated_by: s.uid }).eq("id", v).select("id")); }); }
export async function saveTemplate(id: string | null, raw: unknown): Promise<Result> {
  return act(S.templateSchema, raw, async (v, s) => { if (id) affected(await s.db.from("message_templates").update(v).eq("id", id).select("id")); else must(await s.db.from("message_templates").insert({ ...v, organization_id: s.org }).select("id")); });
}

// ───────── Lecture : sélecteurs et recherche globale ─────────
export type Pick = { id: string; label: string; sub?: string };
export async function pickEntities(kind: "contact" | "property" | "transaction" | "mandate", q: string, id?: string): Promise<Pick[]> {
  const { db, org } = await getSession();
  const n = q.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[%_,()\\]/g, " ").trim().split(/\s+/).join("%");
  if (kind === "contact") {
    let r = db.from("contacts").select("id, display_name, city, phone").eq("organization_id", org).is("anonymized_at", null).order("sort_name").limit(8);
    r = id ? r.eq("id", id) : r.is("archived_at", null); if (n) r = r.like("search_text", `%${n}%`);
    return ((await r).data ?? []).map((c) => ({ id: c.id, label: c.display_name!, sub: [c.city, c.phone].filter(Boolean).join(" · ") }));
  }
  if (kind === "property") {
    let r = db.from("properties").select("id, title, type, city, price, surface, reference").eq("organization_id", org).order("created_at", { ascending: false }).limit(8);
    r = id ? r.eq("id", id) : r.is("archived_at", null); if (n) r = r.like("search_text", `%${n}%`);
    return ((await r).data ?? []).map((p) => ({ id: p.id, label: p.title || `${PROPERTY_TYPE[p.type as keyof typeof PROPERTY_TYPE]} — ${p.city}`, sub: [p.reference, p.surface && m2(p.surface), p.price && eur(p.price)].filter(Boolean).join(" · ") }));
  }
  if (kind === "mandate") {
    let r = db.from("mandates").select("id, number, status, contacts(display_name), properties(city)").eq("organization_id", org).order("created_at", { ascending: false }).limit(20);
    if (id) r = r.eq("id", id);
    return ((await r).data ?? []).map((m) => ({ id: m.id, label: m.number ? `Mandat n° ${m.number}` : "Mandat (brouillon)", sub: [m.contacts?.display_name, m.properties?.city, MANDATE_STATUS[m.status as keyof typeof MANDATE_STATUS]].filter(Boolean).join(" · ") }));
  }
  let r = db.from("transactions").select("id, title, pipeline_stages(label)").eq("organization_id", org).order("updated_at", { ascending: false }).limit(8);
  r = id ? r.eq("id", id) : r.eq("status", "ouvert"); if (q.trim()) r = r.ilike("title", `%${q.trim().replace(/[%_]/g, "")}%`);
  return ((await r).data ?? []).map((t) => ({ id: t.id, label: t.title, sub: t.pipeline_stages?.label }));
}
export async function globalSearch(q: string) { const { db, org } = await getSession(); return (await db.rpc("global_search", { p_org: org, p_query: q.slice(0, 100) })).data ?? []; }
export async function loadAppointment(id: string) {
  const { db, org } = await getSession();
  const { data: a } = await db.from("appointments").select("*, visits(id), contacts(display_name, phone), properties(title, type, city)").eq("id", one.parse(id)).eq("organization_id", org).maybeSingle();
  return a && { ...a, date: parisDate(a.starts_at), start: parisTime(a.starts_at), duration: Math.round((Date.parse(a.ends_at) - Date.parse(a.starts_at)) / 60_000) };
}
