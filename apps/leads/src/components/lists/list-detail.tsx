"use client";

import { ArrowRightLeft, ChevronLeft, ListMinus, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CompanyBrowser } from "@/components/companies/company-browser";
import { useCrmMeta } from "@/components/companies/use-crm-meta";
import { Button } from "@/components/ui/button";
import { STATUS_DOT } from "@/components/ui/misc";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/overlays";
import type { CompanyListQuery } from "@/domain/search/list-query";
import { api } from "@/lib/api-client";
import { useAction } from "@/lib/use-action";
import { cn, formatNumber } from "@/lib/utils";
import { ListEditor } from "./list-editor";

export function ListDetail({
  list,
  stats,
  initial,
}: {
  list: { id: string; name: string; description: string; color: string };
  stats: { total: number; contacted: number; won: number; withoutWebsite: number };
  initial: CompanyListQuery;
}) {
  const router = useRouter();
  const { lists } = useCrmMeta();
  const { run } = useAction();
  const [editOpen, setEditOpen] = useState(false);
  const others = lists.filter((l) => l.id !== list.id);

  return (
    <div className="mx-auto grid w-full grid-cols-1 max-w-[1400px] gap-4 p-4 sm:p-6">
      <div className="grid gap-2">
        <Link href="/lists" className="inline-flex w-fit items-center gap-1 text-xs text-subtle hover:text-fg">
          <ChevronLeft className="size-3.5" />
          Mes listes
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className={cn("size-2.5 rounded-full", STATUS_DOT[list.color] ?? STATUS_DOT.blue)} />
              <h2 className="truncate text-xl font-semibold tracking-tight text-fg">{list.name}</h2>
            </div>
            {list.description ? <p className="mt-0.5 text-[13px] text-muted">{list.description}</p> : null}
            <p className="mt-1 text-xs text-subtle">
              {formatNumber(stats.total)} entreprise(s) · {formatNumber(stats.contacted)} contactée(s) · {formatNumber(stats.won)} signée(s) · {formatNumber(stats.withoutWebsite)} sans site identifié
            </p>
          </div>
          <div className="flex gap-1.5">
            <Button onClick={() => setEditOpen(true)}>
              <Pencil />
              Modifier
            </Button>
            <Button
              variant="danger-ghost"
              onClick={async () => {
                if (!confirm(`Supprimer la liste « ${list.name} » ? Les prospects sont conservés.`)) return;
                const r = await run("del", () => api(`/api/lists/${list.id}`, { method: "DELETE" }), "Liste supprimée", { refresh: false });
                if (r) router.push("/lists");
              }}
            >
              <Trash2 />
              Supprimer
            </Button>
          </div>
        </div>
      </div>

      <CompanyBrowser
        initial={initial}
        fixed={{ liste: list.id }}
        showTabs={false}
        exportScope={{ scope: "list", listId: list.id, label: `Liste « ${list.name} »` }}
        emptyText="Cette liste est vide. Ajoutez des entreprises depuis une recherche ou la base Prospects."
        dateColumn="saved_at"
        extraBulk={(ids, done) => (
          <>
            <Button size="sm" variant="ghost" onClick={() => run("rm", () => api<{ removed: number }>(`/api/lists/${list.id}/items`, { method: "DELETE", body: { companyIds: ids } }), (r: { removed: number }) => `${r.removed} retirée(s) de la liste`).then(done)}>
              <ListMinus />
              Retirer
            </Button>
            {others.length > 0 && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button size="sm" variant="ghost">
                    <ArrowRightLeft />
                    Déplacer
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="max-h-72 overflow-y-auto">
                  <DropdownMenuLabel>Déplacer vers</DropdownMenuLabel>
                  {others.map((l) => (
                    <DropdownMenuItem
                      key={l.id}
                      onSelect={() =>
                        run("mv", () => api<{ removed: number }>(`/api/lists/${list.id}/items`, { method: "DELETE", body: { companyIds: ids, moveTo: l.id } }), (r: { removed: number }) => `${r.removed} déplacée(s) vers « ${l.name} »`).then(done)
                      }
                    >
                      <span className={cn("size-2 rounded-full", STATUS_DOT[l.color] ?? STATUS_DOT.blue)} />
                      {l.name}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </>
        )}
      />

      <ListEditor open={editOpen} onOpenChange={setEditOpen} list={list} onDone={() => router.refresh()} />
    </div>
  );
}
