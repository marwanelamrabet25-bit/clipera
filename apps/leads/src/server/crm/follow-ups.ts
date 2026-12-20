import "server-only";
import type { FollowUpItem } from "@/domain/crm/types";
import type { Db } from "@/server/supabase/server";

const SELECT =
  "id, title, notes, type, status, due_at, completed_at, sequence, prospect_id, prospects!inner(company_id, do_not_contact, prospect_statuses(label), companies!inner(name, city, phone, email, commercial_opposition))";

type Row = {
  id: string;
  title: string;
  notes: string;
  type: string;
  status: string;
  due_at: string;
  completed_at: string | null;
  sequence: number;
  prospect_id: string;
  prospects: { company_id: string; do_not_contact: boolean; prospect_statuses: { label: string } | null; companies: { name: string; city: string | null; phone: string | null; email: string | null; commercial_opposition: boolean } };
};

export function toFollowUpItem(r: Row): FollowUpItem {
  return {
    id: r.id,
    title: r.title,
    notes: r.notes,
    type: r.type,
    status: r.status,
    dueAt: r.due_at,
    completedAt: r.completed_at,
    sequence: r.sequence,
    prospectId: r.prospect_id,
    companyId: r.prospects.company_id,
    company: r.prospects.companies.name,
    city: r.prospects.companies.city,
    phone: r.prospects.companies.phone,
    email: r.prospects.companies.email,
    statusLabel: r.prospects.prospect_statuses?.label ?? null,
    doNotContact: r.prospects.do_not_contact || r.prospects.companies.commercial_opposition,
  };
}

/** Relances entre deux dates (toutes si non bornées), triées par échéance. */
export async function loadFollowUps(db: Db, opts: { from?: string; to?: string; status?: "open" | "closed"; limit?: number }): Promise<FollowUpItem[]> {
  let q = db.from("follow_up_tasks").select(SELECT);
  if (opts.from) q = q.gte("due_at", opts.from);
  if (opts.to) q = q.lte("due_at", opts.to);
  if (opts.status === "open") q = q.eq("status", "open");
  if (opts.status === "closed") q = q.neq("status", "open");
  const { data, error } = await q.order("due_at", { ascending: true }).limit(opts.limit ?? 500);
  if (error) throw new Error(error.message);
  return ((data ?? []) as unknown as Row[]).map(toFollowUpItem);
}
