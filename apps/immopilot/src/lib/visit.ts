import "server-only";
import { cache } from "react";
import { getSession } from "./session";
/** Visite complète : client et critères, bien, compte rendu, visites précédentes. */
export const loadVisit = cache(async (id: string) => {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null; const { db, org } = await getSession();
  const { data: v } = await db.from("visits").select("*, appointments(id, title, starts_at, ends_at, location, notes, status, type), contacts(id, display_name, phone, email, contact_preference, notes, buyer_criteria(*)), properties(id, title, type, city, address, postal_code, price, surface, land_surface, rooms, bedrooms, dpe, features, description, private_notes, reference), visit_reports(*)").eq("id", id).eq("organization_id", org).maybeSingle();
  if (!v) return null; const { data: others } = v.contact_id ? await db.from("visits").select("id, status, scheduled_at, assigned_to, contacts(id, display_name), properties(id, title, type, city, address), visit_reports(interest, next_action, comments)").eq("contact_id", v.contact_id).neq("id", id).order("scheduled_at", { ascending: false }).limit(5) : { data: [] };
  return { ...v, others: others ?? [] };
});
export type VisitFull = NonNullable<Awaited<ReturnType<typeof loadVisit>>>;
