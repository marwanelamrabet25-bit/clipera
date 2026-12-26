import type { Metadata } from "next";
import { getSession } from "@/lib/session";
import { listParams, type SP } from "@/lib/list-params";
import { listContacts } from "@/lib/queries";
import { ClientsTable } from "@/components/clients/table";
export const metadata: Metadata = { title: "Clients" };
export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const s = await getSession(); const { rows, total } = await listContacts(s, listParams(await searchParams, ["role", "statut", "responsable", "archives"]));
  return <ClientsTable rows={rows} total={total} />;
}
