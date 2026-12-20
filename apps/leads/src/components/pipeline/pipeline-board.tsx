"use client";

import { Ban, CalendarClock, Columns3, Search, Star, Table2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { CompanyBrowser } from "@/components/companies/company-browser";
import { ScoreBadge, WebsiteBadge } from "@/components/data/badges";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, EmptyState, STATUS_DOT } from "@/components/ui/misc";
import { useNow } from "@/lib/use-now";
import type { CompanyListQuery } from "@/domain/search/list-query";
import { api } from "@/lib/api-client";
import { cn, formatNumber, relativeTime } from "@/lib/utils";

export type PipelineStatus = { id: string; label: string; color: string; kind: string };
export type PipelineCard = {
  companyId: string;
  prospectId: string;
  name: string;
  city: string | null;
  category: string | null;
  score: number | null;
  websiteStatus: string | null;
  statusId: string | null;
  priority: number;
  isFavorite: boolean;
  doNotContact: boolean;
  lastContactAt: string | null;
  nextFollowUpAt: string | null;
};

const NONE = "__none__";

/** Pipeline commercial : colonnes = statuts configurables, glisser-déposer pour changer de statut (historisé). */
export function PipelineBoard({ statuses, cards: initialCards, truncated, tableQuery, view }: { statuses: PipelineStatus[]; cards: PipelineCard[]; truncated: boolean; tableQuery: CompanyListQuery; view: "kanban" | "tableau" }) {
  const router = useRouter();
  const [cards, setCards] = useState(initialCards);
  const [q, setQ] = useState("");
  const [dragId, setDragId] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  // Données serveur rafraîchies (router.refresh) : on repart des cartes reçues.
  const [prevInitial, setPrevInitial] = useState(initialCards);
  if (prevInitial !== initialCards) {
    setPrevInitial(initialCards);
    setCards(initialCards);
  }
  const now = useNow();

  const columns = useMemo(() => [{ id: NONE, label: "Sans statut", color: "zinc", kind: "open" }, ...statuses], [statuses]);
  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    return t ? cards.filter((c) => `${c.name} ${c.city ?? ""} ${c.category ?? ""}`.toLowerCase().includes(t)) : cards;
  }, [cards, q]);
  const byCol = useMemo(() => {
    const m = new Map<string, PipelineCard[]>();
    for (const c of filtered) {
      const k = c.statusId && statuses.some((s) => s.id === c.statusId) ? c.statusId : NONE;
      m.set(k, [...(m.get(k) ?? []), c]);
    }
    return m;
  }, [filtered, statuses]);

  async function move(card: PipelineCard, colId: string) {
    const target = colId === NONE ? null : colId;
    if (card.statusId === target) return;
    const status = statuses.find((s) => s.id === target);
    if (status?.kind === "blocked" && !confirm(`« ${status.label} » marque « ${card.name} » comme « Ne plus contacter » et annule ses relances. Continuer ?`)) return;
    const prev = cards;
    setCards((cs) => cs.map((c) => (c.prospectId === card.prospectId ? { ...c, statusId: target, doNotContact: c.doNotContact || status?.kind === "blocked" } : c)));
    try {
      await api(`/api/prospects/${card.prospectId}`, { method: "PATCH", body: { statusId: target } });
      toast.success(`${card.name} → ${status?.label ?? "Sans statut"}`);
      router.refresh();
    } catch (e) {
      setCards(prev);
      toast.error((e as Error).message);
    }
  }

  const setView = (v: "kanban" | "tableau") => router.replace(v === "kanban" ? "/pipeline" : "/pipeline?vue_pipeline=tableau", { scroll: false });

  return (
    <div className="mx-auto grid w-full grid-cols-1 max-w-[1600px] gap-4 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 rounded-lg border border-line bg-surface p-0.5">
          <Button size="sm" variant={view === "kanban" ? "secondary" : "ghost"} onClick={() => setView("kanban")}>
            <Columns3 />
            Kanban
          </Button>
          <Button size="sm" variant={view === "tableau" ? "secondary" : "ghost"} onClick={() => setView("tableau")}>
            <Table2 />
            Tableau
          </Button>
        </div>
        {view === "kanban" && (
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-subtle" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filtrer les cartes…" className="w-56 pl-8" />
            </div>
            <span className="text-xs text-subtle">{formatNumber(filtered.length)} prospect(s)</span>
          </div>
        )}
      </div>

      {view === "tableau" ? (
        <CompanyBrowser initial={tableQuery} fixed={{ vue: "suivis" }} showTabs={false} exportScope={{ scope: "tracked", label: "Tous les prospects suivis" }} dateColumn="last_contact_at" emptyText="Aucun prospect suivi." />
      ) : !cards.length ? (
        <Card>
          <EmptyState icon={<Columns3 />} title="Pipeline vide" description="Suivez des entreprises depuis une recherche ou la base Prospects pour les voir apparaître ici." action={<Button asChild variant="primary"><Link href="/search">Lancer une recherche</Link></Button>} />
        </Card>
      ) : (
        <>
          {truncated && <p className="text-xs text-warning-soft">Affichage limité aux 1 500 prospects les plus récemment mis à jour. Utilisez la vue Tableau pour tout parcourir.</p>}
          <div className="flex gap-3 overflow-x-auto pb-3">
            {columns.map((col) => {
              const list = byCol.get(col.id) ?? [];
              if (col.id === NONE && !list.length) return null;
              return (
                <section
                  key={col.id}
                  aria-label={col.label}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setOver(col.id);
                  }}
                  onDragLeave={() => setOver((o) => (o === col.id ? null : o))}
                  onDrop={(e) => {
                    e.preventDefault();
                    setOver(null);
                    const card = cards.find((c) => c.prospectId === e.dataTransfer.getData("text/plain"));
                    if (card) void move(card, col.id);
                  }}
                  className={cn("flex w-72 shrink-0 flex-col rounded-xl border bg-surface/60 transition-colors", over === col.id ? "border-primary-line bg-primary-wash" : "border-line")}
                >
                  <header className="flex items-center justify-between gap-2 border-b border-line px-3 py-2">
                    <span className="flex min-w-0 items-center gap-2">
                      <span className={cn("size-2 shrink-0 rounded-full", STATUS_DOT[col.color] ?? STATUS_DOT.slate)} />
                      <span className="truncate text-[13px] font-medium text-fg">{col.label}</span>
                    </span>
                    <span className="tabular text-xs text-subtle">{list.length}</span>
                  </header>
                  <div className="grid max-h-[calc(100vh-260px)] min-h-24 content-start gap-2 overflow-y-auto p-2">
                    {list.map((c) => (
                      <article
                        key={c.prospectId}
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData("text/plain", c.prospectId);
                          e.dataTransfer.effectAllowed = "move";
                          setDragId(c.prospectId);
                        }}
                        onDragEnd={() => setDragId(null)}
                        className={cn("cursor-grab rounded-lg border border-line bg-elevated p-2.5 transition-opacity active:cursor-grabbing", dragId === c.prospectId && "opacity-40")}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <Link href={`/prospects/${c.companyId}`} className="line-clamp-2 text-[13px] font-medium text-fg hover:underline" draggable={false}>
                            {c.name}
                          </Link>
                          <ScoreBadge score={c.score} />
                        </div>
                        <p className="mt-0.5 truncate text-xs text-subtle">{[c.category, c.city].filter(Boolean).join(" · ") || "—"}</p>
                        <div className="mt-2 flex flex-wrap items-center gap-1">
                          <WebsiteBadge status={c.websiteStatus} />
                          {c.isFavorite && <Star className="size-3.5 fill-warning-soft text-warning-soft" aria-label="Favori" />}
                          {c.doNotContact && <Ban className="size-3.5 text-danger-soft" aria-label="Ne plus contacter" />}
                        </div>
                        {(c.nextFollowUpAt || c.lastContactAt) && (
                          <p className={cn("mt-2 flex items-center gap-1 text-[11px]", now !== null && c.nextFollowUpAt && new Date(c.nextFollowUpAt).getTime() < now ? "text-danger-soft" : "text-subtle")}>
                            <CalendarClock className="size-3" />
                            {c.nextFollowUpAt ? `Relance ${relativeTime(c.nextFollowUpAt)}` : `Contacté ${relativeTime(c.lastContactAt)}`}
                          </p>
                        )}
                        <label className="sr-only" htmlFor={`mv-${c.prospectId}`}>
                          Déplacer {c.name}
                        </label>
                        <select
                          id={`mv-${c.prospectId}`}
                          className="sr-only focus:not-sr-only focus:mt-2 focus:w-full focus:rounded focus:bg-surface focus:text-xs"
                          value={c.statusId ?? NONE}
                          onChange={(e) => void move(c, e.target.value)}
                        >
                          {columns.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.label}
                            </option>
                          ))}
                        </select>
                      </article>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
          <p className="text-xs text-subtle">Glissez une carte vers une colonne pour changer son statut (au clavier : Tab jusqu&apos;à la carte puis choisissez le statut). Chaque changement est historisé.</p>
        </>
      )}
    </div>
  );
}
