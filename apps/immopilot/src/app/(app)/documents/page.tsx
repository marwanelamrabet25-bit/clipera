import type { Metadata } from "next";
import { getSession } from "@/lib/session";
import { listParams, type SP } from "@/lib/list-params";
import { listDocuments } from "@/lib/queries";
import { propertyFull } from "@/lib/names";
import { DocumentsView, type MissingGroup } from "@/components/documents/view";
export const metadata: Metadata = { title: "Documents" };
export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const s = await getSession(); const sp = await searchParams; const miss = sp.vue === "manquants";
  const [l, m] = await Promise.all([miss ? { rows: [], total: 0 } : listDocuments(s, listParams(sp, ["categorie"])), s.db.rpc("missing_documents", { p_org: s.org })]); const rows = m.data ?? [];
  const idsOf = (t: string) => [...new Set(rows.filter((r) => r.entity_type === t).map((r) => r.entity_id))]; const mids = idsOf("mandat"), tids = idsOf("transaction"); const groups: MissingGroup[] = [];
  if (miss && rows.length) {
    const [ma, tr] = await Promise.all([mids.length ? s.db.from("mandates").select("id, number, properties(title, type, city), contacts(display_name)").in("id", mids) : { data: [] }, tids.length ? s.db.from("transactions").select("id, title").in("id", tids) : { data: [] }]);
    for (const t of tr.data ?? []) groups.push({ id: t.id, kind: "transaction", title: t.title, items: rows.filter((r) => r.entity_id === t.id) });
    for (const x of ma.data ?? []) groups.push({ id: x.id, kind: "mandat", title: `${x.number ? `Mandat n° ${x.number}` : "Mandat en préparation"}, ${x.properties ? propertyFull(x.properties) : x.contacts?.display_name}`, items: rows.filter((r) => r.entity_id === x.id) });
  }
  return <DocumentsView rows={l.rows} total={l.total} missing={rows.length} groups={groups} />;
}
