import { CompanyBrowser } from "@/components/companies/company-browser";
import { parseListQuery } from "@/domain/search/list-query";
import { requireMember } from "@/server/auth";

export default async function ProspectsPage({ searchParams }: PageProps<"/prospects">) {
  await requireMember();
  const initial = parseListQuery(await searchParams);
  return (
    <div className="mx-auto w-full max-w-[1400px] p-4 sm:p-6">
      <CompanyBrowser initial={initial} exportScope={{ scope: "tracked", label: "Tous les prospects suivis" }} emptyText="Aucune entreprise. Lancez une recherche pour alimenter votre base." />
    </div>
  );
}
