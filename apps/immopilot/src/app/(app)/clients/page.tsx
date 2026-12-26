import type { Metadata } from "next";
import { getSession } from "@/lib/session";
import { listParams, type SP } from "@/lib/list-params";
import { listContacts, retentionLimit } from "@/lib/queries";
import { ClientsTable } from "@/components/clients/table";
export const metadata: Metadata = { title: "Clients" };
export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const s = await getSession(); const sp = await searchParams; const { rows, total } = await listContacts(s, listParams(sp, ["role", "statut", "responsable", "archives"]), await retentionLimit(s, sp));
  return <ClientsTable rows={rows} total={total} />;
}
