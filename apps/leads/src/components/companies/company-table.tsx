"use client";

import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Copy, ExternalLink, Globe, Mail, MapPin, Phone, Share2, Star, UserPlus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ScoreBadge, StatusBadge, WebsiteBadge } from "@/components/data/badges";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/input";
import { EmptyState, Skeleton } from "@/components/ui/misc";
import { Checkbox, ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuTrigger, Tooltip } from "@/components/ui/overlays";
import { contactLookupLinks } from "@/domain/contact/lookup-links";
import { formatPhone, phoneHref } from "@/domain/normalize/contact";
import type { CompanyListQuery, CompanyListRow } from "@/domain/search/list-query";
import { api } from "@/lib/api-client";
import { cn, formatDate, formatNumber } from "@/lib/utils";

type Sort = CompanyListQuery["sort"];

export type CompanyTableProps = {
  rows: CompanyListRow[];
  total: number;
  page: number;
  size: number;
  sort: Sort;
  dir: "asc" | "desc";
  loading?: boolean;
  selected: Set<string>;
  onSelect: (next: Set<string>) => void;
  onSort: (sort: Sort, dir: "asc" | "desc") => void;
  onPage: (page: number, size?: number) => void;
  onChanged?: () => void;
  showDistance?: boolean;
  dateColumn?: "first_seen_at" | "saved_at" | "last_contact_at" | "next_follow_up_at";
  empty?: React.ReactNode;
};

function SortHeader({ label, k, sort, dir, onSort, className }: { label: string; k: Sort; sort: Sort; dir: "asc" | "desc"; onSort: CompanyTableProps["onSort"]; className?: string }) {
  const active = sort === k;
  return (
    <th className={cn("px-3 py-2 font-medium", className)} aria-sort={active ? (dir === "asc" ? "ascending" : "descending") : "none"}>
      <button className={cn("inline-flex items-center gap-1 hover:text-fg", active && "text-fg")} onClick={() => onSort(k, active && dir === "desc" ? "asc" : "desc")}>
        {label}
        {active ? dir === "asc" ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" /> : null}
      </button>
    </th>
  );
}

const DATE_LABEL = { first_seen_at: "Découverte", saved_at: "Ajouté", last_contact_at: "Dernier contact", next_follow_up_at: "Prochaine relance" } as const;

export function CompanyTable(p: CompanyTableProps) {
  const router = useRouter();
  const dateCol = p.dateColumn ?? "first_seen_at";
  const pageIds = p.rows.map((r) => r.id);
  const allOnPage = pageIds.length > 0 && pageIds.every((id) => p.selected.has(id));
  const someOnPage = pageIds.some((id) => p.selected.has(id));
  const from = p.total === 0 ? 0 : (p.page - 1) * p.size + 1;
  const to = Math.min(p.total, p.page * p.size);
  const pages = Math.max(1, Math.ceil(p.total / p.size));

  function toggle(id: string) {
    const n = new Set(p.selected);
    if (n.has(id)) n.delete(id);
    else n.add(id);
    p.onSelect(n);
  }
  function togglePage() {
    const n = new Set(p.selected);
    if (allOnPage) pageIds.forEach((id) => n.delete(id));
    else pageIds.forEach((id) => n.add(id));
    p.onSelect(n);
  }
  async function quick(body: Record<string, unknown>, url: string, msg: string) {
    try {
      await api(url, { body });
      toast.success(msg);
      p.onChanged?.();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  const sortOptions: { k: Sort; label: string }[] = [
    { k: "score", label: "Score" },
    { k: "name", label: "Nom" },
    ...(p.showDistance ? [{ k: "distance_km" as Sort, label: "Distance" }] : []),
    { k: dateCol, label: DATE_LABEL[dateCol] },
  ];

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface">
      {/* Téléphone : une carte par entreprise, numéro en gros bouton d'appel. */}
      <div className="md:hidden">
        <div className="flex items-center gap-2 border-b border-line bg-elevated/60 px-3 py-2 text-xs text-muted">
          <Checkbox checked={allOnPage ? true : someOnPage ? "indeterminate" : false} onCheckedChange={togglePage} aria-label="Sélectionner la page" />
          <span className="mr-auto">Tout</span>
          <NativeSelect className="h-8 w-auto text-xs" value={p.sort} onChange={(e) => p.onSort(e.target.value as Sort, e.target.value === "name" || e.target.value === "distance_km" ? "asc" : "desc")} aria-label="Trier par">
            {sortOptions.map((o) => (
              <option key={o.k} value={o.k}>
                Tri : {o.label}
              </option>
            ))}
          </NativeSelect>
          <Button variant="ghost" size="icon-sm" onClick={() => p.onSort(p.sort, p.dir === "asc" ? "desc" : "asc")} aria-label={p.dir === "asc" ? "Ordre croissant" : "Ordre décroissant"}>
            {p.dir === "asc" ? <ArrowUp className="size-4" /> : <ArrowDown className="size-4" />}
          </Button>
        </div>
        <ul className="divide-y divide-line">
          {p.loading && !p.rows.length
            ? Array.from({ length: 6 }).map((_, i) => (
                <li key={i} className="grid gap-2 px-3 py-3">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-3 w-1/2" />
                  <Skeleton className="h-9 w-40" />
                </li>
              ))
            : p.rows.map((r) => (
                <li key={r.id} className={cn("flex gap-3 px-3 py-3", p.selected.has(r.id) && "bg-primary-wash/40", p.loading && "opacity-60")}>
                  <Checkbox className="mt-0.5" checked={p.selected.has(r.id)} onCheckedChange={() => toggle(r.id)} aria-label={`Sélectionner ${r.name}`} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <Link href={`/prospects/${r.id}`} className="min-w-0 text-[14px] font-medium leading-snug text-fg">
                        {r.name}
                        {r.is_favorite && <Star className="ml-1 inline size-3 fill-warning text-warning" aria-label="Favori" />}
                      </Link>
                      <ScoreBadge score={r.score} className="shrink-0" />
                    </div>
                    <p className="mt-0.5 truncate text-xs text-subtle">
                      {[r.category_label ?? r.naf_label, [r.postal_code, r.city].filter(Boolean).join(" ")].filter(Boolean).join(" · ") || "—"}
                      {p.showDistance && r.distance_km != null ? ` · ${r.distance_km.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} km` : ""}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      {r.phone ? (
                        <a href={phoneHref(r.phone)} className="tabular inline-flex h-9 items-center gap-1.5 rounded-lg border border-success/30 bg-success-wash px-3 text-[13px] font-medium text-success-soft active:opacity-80">
                          <Phone className="size-4" />
                          {formatPhone(r.phone)}
                        </a>
                      ) : (
                        <a
                          href={contactLookupLinks({ name: r.name, postalCode: r.postal_code, city: r.city })[0]!.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-xs text-muted active:bg-hover"
                        >
                          <MapPin className="size-4" />
                          Chercher le n°
                        </a>
                      )}
                      <WebsiteBadge status={r.website_status} />
                      {r.do_not_contact ? <span className="text-xs text-danger-soft">Ne plus contacter</span> : r.prospect_id ? <StatusBadge label={r.status_label} color={r.status_color} /> : null}
                      {r.admin_status === "closed" && <span className="rounded bg-danger-wash px-1 text-[10px] text-danger-soft">Fermé</span>}
                    </div>
                  </div>
                </li>
              ))}
        </ul>
      </div>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[860px] text-[13px]">
          <thead className="border-b border-line bg-elevated/60 text-left text-xs text-muted">
            <tr>
              <th className="w-10 px-3 py-2">
                <Checkbox checked={allOnPage ? true : someOnPage ? "indeterminate" : false} onCheckedChange={togglePage} aria-label="Sélectionner la page" />
              </th>
              <SortHeader label="Entreprise" k="name" {...p} />
              <SortHeader label="Score" k="score" {...p} className="w-20" />
              <th className="px-3 py-2 font-medium">Site</th>
              <th className="px-3 py-2 font-medium">Contact</th>
              <th className="px-3 py-2 font-medium">Statut</th>
              {p.showDistance && <SortHeader label="Distance" k="distance_km" {...p} className="w-24" />}
              <SortHeader label={DATE_LABEL[dateCol]} k={dateCol} {...p} className="w-32" />
            </tr>
          </thead>
          <tbody>
            {p.loading && !p.rows.length
              ? Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i} className="border-b border-line last:border-0">
                    <td colSpan={p.showDistance ? 8 : 7} className="px-3 py-2.5">
                      <Skeleton className="h-5 w-full" />
                    </td>
                  </tr>
                ))
              : p.rows.map((r) => (
                  <ContextMenu key={r.id}>
                    <ContextMenuTrigger asChild>
                      <tr
                        className={cn("group cursor-pointer border-b border-line transition-colors last:border-0 hover:bg-hover/60", p.selected.has(r.id) && "bg-primary-wash/40", p.loading && "opacity-60")}
                        onClick={(e) => {
                          if ((e.target as HTMLElement).closest("button,a,[role=checkbox]")) return;
                          router.push(`/prospects/${r.id}`);
                        }}
                      >
                        <td className="px-3 py-2" onClick={(e) => e.stopPropagation()}>
                          <Checkbox checked={p.selected.has(r.id)} onCheckedChange={() => toggle(r.id)} aria-label={`Sélectionner ${r.name}`} />
                        </td>
                        <td className="max-w-[340px] px-3 py-2">
                          <div className="flex items-center gap-1.5">
                            <Link href={`/prospects/${r.id}`} className="truncate font-medium text-fg hover:underline">
                              {r.name}
                            </Link>
                            {r.is_favorite && <Star className="size-3 shrink-0 fill-warning text-warning" aria-label="Favori" />}
                            {r.admin_status === "closed" && <span className="shrink-0 rounded bg-danger-wash px-1 text-[10px] text-danger-soft">Fermé</span>}
                          </div>
                          <p className="truncate text-xs text-subtle">{[r.category_label ?? r.naf_label, [r.postal_code, r.city].filter(Boolean).join(" ")].filter(Boolean).join(" · ") || "—"}</p>
                        </td>
                        <td className="px-3 py-2">
                          <ScoreBadge score={r.score} />
                        </td>
                        <td className="px-3 py-2">
                          <WebsiteBadge status={r.website_status} />
                        </td>
                        <td className="px-3 py-2">
                          {r.phone ? (
                            <a href={phoneHref(r.phone)} className="tabular inline-flex items-center gap-1 whitespace-nowrap font-medium text-fg hover:underline" title="Appeler">
                              <Phone className="size-3.5 text-success" />
                              {formatPhone(r.phone)}
                            </a>
                          ) : (
                            <a
                              href={contactLookupLinks({ name: r.name, postalCode: r.postal_code, city: r.city })[0]!.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 whitespace-nowrap text-xs text-subtle hover:text-fg hover:underline"
                              title="Aucun téléphone dans les sources : chercher la fiche sur Google Maps"
                            >
                              <MapPin className="size-3.5" />
                              Chercher le n°
                            </a>
                          )}
                          <div className="mt-0.5 flex items-center gap-2 text-subtle [&_svg]:size-3">
                            <Tooltip content={r.email ? r.email : "E-mail non trouvé"}>
                              <Mail className={r.email ? "text-fg" : "opacity-35"} />
                            </Tooltip>
                            <Tooltip content={`${r.social_count ?? 0} réseau(x) social(aux) trouvé(s)`}>
                              <span className="inline-flex items-center gap-0.5">
                                <Share2 className={r.social_count ? "text-fg" : "opacity-35"} />
                                {r.social_count ? <span className="tabular text-[11px] text-muted">{r.social_count}</span> : null}
                              </span>
                            </Tooltip>
                          </div>
                        </td>
                        <td className="px-3 py-2">
                          {r.do_not_contact ? <span className="text-xs text-danger-soft">Ne plus contacter</span> : <StatusBadge label={r.status_label} color={r.status_color} />}
                        </td>
                        {p.showDistance && <td className="tabular px-3 py-2 text-muted">{r.distance_km != null ? `${r.distance_km.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} km` : "—"}</td>}
                        <td className="px-3 py-2 text-xs text-muted">{formatDate(r[dateCol] ?? null)}</td>
                      </tr>
                    </ContextMenuTrigger>
                    <ContextMenuContent>
                      <ContextMenuItem onSelect={() => router.push(`/prospects/${r.id}`)}>
                        <ExternalLink className="size-4" /> Ouvrir la fiche
                      </ContextMenuItem>
                      <ContextMenuItem onSelect={() => window.open(`/prospects/${r.id}`, "_blank", "noopener")}>
                        <ExternalLink className="size-4" /> Ouvrir dans un nouvel onglet
                      </ContextMenuItem>
                      <ContextMenuSeparator />
                      {!r.prospect_id && (
                        <ContextMenuItem onSelect={() => quick({ companyIds: [r.id] }, "/api/prospects", "Ajoutée au suivi")}>
                          <UserPlus className="size-4" /> Suivre
                        </ContextMenuItem>
                      )}
                      <ContextMenuItem onSelect={() => quick({ action: "favorite", companyIds: [r.id], value: !r.is_favorite }, "/api/prospects/bulk", r.is_favorite ? "Retirée des favoris" : "Ajoutée aux favoris")}>
                        <Star className="size-4" /> {r.is_favorite ? "Retirer des favoris" : "Ajouter aux favoris"}
                      </ContextMenuItem>
                      {r.phone && (
                        <ContextMenuItem
                          onSelect={() => {
                            void navigator.clipboard.writeText(r.phone!);
                            toast.success("Téléphone copié");
                          }}
                        >
                          <Copy className="size-4" /> Copier le téléphone
                        </ContextMenuItem>
                      )}
                      {!r.phone && (
                        <ContextMenuItem onSelect={() => window.open(contactLookupLinks({ name: r.name, postalCode: r.postal_code, city: r.city })[0]!.href, "_blank", "noopener,noreferrer")}>
                          <MapPin className="size-4" /> Chercher le numéro (Google Maps)
                        </ContextMenuItem>
                      )}
                      {r.website_url && (
                        <ContextMenuItem onSelect={() => window.open(r.website_url!, "_blank", "noopener,noreferrer")}>
                          <Globe className="size-4" /> Ouvrir le site
                        </ContextMenuItem>
                      )}
                    </ContextMenuContent>
                  </ContextMenu>
                ))}
          </tbody>
        </table>
      </div>
      {!p.loading && !p.rows.length && (p.empty ?? <EmptyState title="Aucune entreprise" description="Aucun résultat ne correspond à ces filtres." />)}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-3 py-2 text-xs text-muted">
        <span className="tabular">
          {formatNumber(from)}–{formatNumber(to)} sur {formatNumber(p.total)}
        </span>
        <div className="flex items-center gap-2">
          <NativeSelect className="hidden h-7 w-24 text-xs sm:block" value={p.size} onChange={(e) => p.onPage(1, Number(e.target.value))} aria-label="Lignes par page">
            {[25, 50, 100, 200].map((n) => (
              <option key={n} value={n}>
                {n} / page
              </option>
            ))}
          </NativeSelect>
          <Button variant="ghost" size="icon" className="sm:size-7" disabled={p.page <= 1} onClick={() => p.onPage(p.page - 1)} aria-label="Page précédente">
            <ChevronLeft className="size-4" />
          </Button>
          <span className="tabular">
            {p.page} / {formatNumber(pages)}
          </span>
          <Button variant="ghost" size="icon" className="sm:size-7" disabled={p.page >= pages} onClick={() => p.onPage(p.page + 1)} aria-label="Page suivante">
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
