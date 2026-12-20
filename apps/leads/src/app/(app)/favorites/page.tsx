import { CompanyBrowser } from "@/components/companies/company-browser";
import { parseListQuery } from "@/domain/search/list-query";
import { requireMember } from "@/server/auth";

export default async function FavoritesPage({ searchParams }: PageProps<"/favorites">) {
  await requireMember();
  const initial = parseListQuery(await searchParams);
  return (
    <div className="mx-auto w-full max-w-[1400px] p-4 sm:p-6">
      <CompanyBrowser initial={{ ...initial, vue: "toutes" }} fixed={{ favoris: "1" }} showTabs={false} exportScope={{ scope: "selection", label: "Favoris" }} dateColumn="saved_at" emptyText="Aucun favori. Ajoutez des entreprises en favori depuis une fiche, un tableau ou le menu contextuel (clic droit)." />
    </div>
  );
}
