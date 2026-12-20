"use client";

import { ListChecks, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, EmptyState, STATUS_DOT } from "@/components/ui/misc";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/overlays";
import { api } from "@/lib/api-client";
import { useAction } from "@/lib/use-action";
import { cn, formatNumber, relativeTime } from "@/lib/utils";
import { ListEditor } from "./list-editor";

export type ListCard = {
  id: string;
  name: string;
  description: string;
  color: string;
  total: number;
  contacted: number;
  won: number;
  withoutWebsite: number;
  avgScore: number | null;
  updatedAt: string | null;
};

export function ListsView({ lists }: { lists: ListCard[] }) {
  const router = useRouter();
  const { run } = useAction();
  const [editing, setEditing] = useState<ListCard | null>(null);
  const [open, setOpen] = useState(false);

  return (
    <div className="mx-auto grid w-full grid-cols-1 max-w-[1400px] gap-4 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-muted">
          {lists.length} liste(s). Une entreprise peut appartenir à plusieurs listes ; supprimer une liste ne supprime aucun prospect.
        </p>
        <Button
          variant="primary"
          onClick={() => {
            setEditing(null);
            setOpen(true);
          }}
        >
          <Plus />
          Nouvelle liste
        </Button>
      </div>

      {lists.length ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {lists.map((l) => (
            <Card key={l.id} className="group relative transition-colors hover:border-line-strong">
              <Link href={`/lists/${l.id}`} className="block p-4">
                <div className="flex items-center gap-2 pr-8">
                  <span className={cn("size-2.5 shrink-0 rounded-full", STATUS_DOT[l.color] ?? STATUS_DOT.blue)} />
                  <h3 className="truncate text-sm font-semibold text-fg">{l.name}</h3>
                </div>
                {l.description ? <p className="mt-1 line-clamp-2 text-xs text-subtle">{l.description}</p> : null}
                <dl className="mt-4 grid grid-cols-4 gap-2">
                  <Metric label="Entreprises" value={formatNumber(l.total)} />
                  <Metric label="Contactées" value={formatNumber(l.contacted)} />
                  <Metric label="Signées" value={formatNumber(l.won)} />
                  <Metric label="Score moyen" value={l.avgScore != null ? Math.round(l.avgScore) : "—"} />
                </dl>
                <p className="mt-3 text-xs text-subtle">
                  {formatNumber(l.withoutWebsite)} sans site identifié · modifiée {relativeTime(l.updatedAt)}
                </p>
              </Link>
              <div className="absolute top-3 right-3">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button size="icon-sm" variant="ghost" aria-label={`Actions pour ${l.name}`}>
                      <MoreHorizontal />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuItem
                      onSelect={() => {
                        setEditing(l);
                        setOpen(true);
                      }}
                    >
                      <Pencil />
                      Modifier
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      danger
                      onSelect={() => {
                        if (confirm(`Supprimer la liste « ${l.name} » ? Les prospects sont conservés.`)) void run("del", () => api(`/api/lists/${l.id}`, { method: "DELETE" }), "Liste supprimée");
                      }}
                    >
                      <Trash2 />
                      Supprimer
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <EmptyState
            icon={<ListChecks />}
            title="Aucune liste"
            description="Créez des listes pour organiser vos prospects (par ville, secteur, campagne…). Vous pouvez aussi ajouter des entreprises depuis une recherche ou la base Prospects."
            action={
              <Button variant="primary" onClick={() => setOpen(true)}>
                <Plus />
                Créer une liste
              </Button>
            }
          />
        </Card>
      )}

      <ListEditor open={open} onOpenChange={setOpen} list={editing} onDone={(id) => (editing ? router.refresh() : router.push(`/lists/${id}`))} />
    </div>
  );
}

function Metric({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-[11px] text-subtle">{label}</dt>
      <dd className="tabular text-sm font-semibold text-fg">{value}</dd>
    </div>
  );
}
