"use client";

import { Bookmark, Copy, ExternalLink, History, MoreHorizontal, Pencil, Play, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Badge, Card, CardHeader, EmptyState } from "@/components/ui/misc";
import { Dialog, DialogContent, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger, Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/overlays";
import { JOB_STATUS } from "@/domain/crm/labels";
import { api } from "@/lib/api-client";
import { useAction } from "@/lib/use-action";
import { formatDateTime, formatNumber, relativeTime } from "@/lib/utils";

export type HistoryJob = { id: string; name: string; status: string; summary: string; results: number; raw: number; done: number; total: number; failed: number; createdAt: string; finishedAt: string | null; providers: string[]; limits: number; capped: boolean };
export type HistorySaved = { id: string; name: string; lastRunAt: string | null; lastJobId: string | null; createdAt: string };

const PROVIDERS: Record<string, string> = { sirene: "SIRENE", osm: "OSM" };

/** Historique : recherches lancées (statut réel, résultats, limites) et recherches enregistrées. */
export function HistoryView({ jobs, saved, page, pages, total }: { jobs: HistoryJob[]; saved: HistorySaved[]; page: number; pages: number; total: number }) {
  const { run } = useAction();
  const [rename, setRename] = useState<HistorySaved | null>(null);
  const [name, setName] = useState("");

  return (
    <div className="mx-auto grid w-full grid-cols-1 max-w-[1200px] gap-4 p-4 sm:p-6">
      <Tabs defaultValue="jobs">
        <TabsList>
          <TabsTrigger value="jobs">
            <History />
            Recherches lancées ({formatNumber(total)})
          </TabsTrigger>
          <TabsTrigger value="saved">
            <Bookmark />
            Enregistrées ({saved.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="jobs" className="pt-4">
          {jobs.length ? (
            <Card>
              <ul className="divide-y divide-line">
                {jobs.map((j) => {
                  const st = JOB_STATUS[j.status] ?? JOB_STATUS.pending!;
                  return (
                    <li key={j.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                      <Link href={`/search?job=${j.id}`} className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="truncate text-[13px] font-medium text-fg hover:underline">{j.name}</span>
                          <Badge tone={st.tone}>{st.label}</Badge>
                          {j.capped && <Badge tone="orange">Plafond atteint</Badge>}
                          {j.providers.map((p) => (
                            <Badge key={p} tone="outline">
                              {PROVIDERS[p] ?? p}
                            </Badge>
                          ))}
                        </div>
                        {j.summary && <p className="mt-0.5 truncate text-xs text-muted">{j.summary}</p>}
                        <p className="mt-0.5 text-xs text-subtle">
                          {formatNumber(j.results)} entreprise(s) · {j.done}/{j.total} tâches{j.failed ? ` · ${j.failed} en échec` : ""}
                          {j.limits ? ` · ${j.limits} limite(s) signalée(s)` : ""} · {formatDateTime(j.createdAt)}
                        </p>
                      </Link>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button size="icon-sm" variant="ghost" aria-label={`Actions pour ${j.name}`}>
                            <MoreHorizontal />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                          <DropdownMenuItem asChild>
                            <Link href={`/search?job=${j.id}`}>
                              <ExternalLink />
                              Ouvrir les résultats
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem asChild>
                            <Link href={`/search?depuis=${j.id}`}>
                              <Copy />
                              Relancer avec ces critères
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            danger
                            onSelect={() => {
                              if (confirm("Supprimer cette recherche de l'historique ? Les entreprises et prospects trouvés sont conservés.")) void run(j.id, () => api(`/api/search/jobs/${j.id}`, { method: "DELETE" }), "Recherche supprimée");
                            }}
                          >
                            <Trash2 />
                            Supprimer
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </li>
                  );
                })}
              </ul>
              {pages > 1 && (
                <div className="flex items-center justify-center gap-2 border-t border-line px-4 py-2.5">
                  <Button asChild size="sm" variant="ghost" disabled={page <= 1}>
                    <Link href={`/research-history?page=${Math.max(1, page - 1)}`} aria-disabled={page <= 1}>
                      Précédent
                    </Link>
                  </Button>
                  <span className="tabular text-xs text-subtle">
                    Page {page} / {pages}
                  </span>
                  <Button asChild size="sm" variant="ghost">
                    <Link href={`/research-history?page=${Math.min(pages, page + 1)}`} aria-disabled={page >= pages}>
                      Suivant
                    </Link>
                  </Button>
                </div>
              )}
            </Card>
          ) : (
            <Card>
              <EmptyState
                icon={<History />}
                title="Aucune recherche"
                description="Vos recherches apparaîtront ici avec leur statut réel (terminée, partielle, en erreur…)."
                action={
                  <Button asChild variant="primary">
                    <Link href="/search">Nouvelle recherche</Link>
                  </Button>
                }
              />
            </Card>
          )}
        </TabsContent>

        <TabsContent value="saved" className="pt-4">
          {saved.length ? (
            <Card>
              <CardHeader title="Recherches enregistrées" description="Relancez une recherche enregistrée pour actualiser ses résultats (nouvelle exécution, mêmes critères)." />
              <ul className="divide-y divide-line">
                {saved.map((s) => (
                  <li key={s.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium text-fg">{s.name}</p>
                      <p className="text-xs text-subtle">{s.lastRunAt ? `Dernière exécution ${relativeTime(s.lastRunAt)}` : "Jamais exécutée"} · créée le {formatDateTime(s.createdAt)}</p>
                    </div>
                    {s.lastJobId && (
                      <Button asChild size="sm" variant="ghost">
                        <Link href={`/search?job=${s.lastJobId}`}>Derniers résultats</Link>
                      </Button>
                    )}
                    <Button asChild size="sm">
                      <Link href={`/search?recherche=${s.id}`}>
                        <Play />
                        Relancer
                      </Link>
                    </Button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button size="icon-sm" variant="ghost" aria-label={`Actions pour ${s.name}`}>
                          <MoreHorizontal />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent>
                        <DropdownMenuItem
                          onSelect={() => {
                            setName(s.name);
                            setRename(s);
                          }}
                        >
                          <Pencil />
                          Renommer
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          danger
                          onSelect={() => {
                            if (confirm(`Supprimer la recherche enregistrée « ${s.name} » ?`)) void run(s.id, () => api(`/api/saved-searches/${s.id}`, { method: "DELETE" }), "Recherche enregistrée supprimée");
                          }}
                        >
                          <Trash2 />
                          Supprimer
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </li>
                ))}
              </ul>
            </Card>
          ) : (
            <Card>
              <EmptyState icon={<Bookmark />} title="Aucune recherche enregistrée" description="Cochez « Enregistrer cette recherche » au lancement pour la retrouver et la relancer ici." />
            </Card>
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={rename !== null} onOpenChange={(o) => !o && setRename(null)}>
        <DialogContent
          title="Renommer la recherche"
          footer={
            <>
              <Button variant="ghost" onClick={() => setRename(null)}>
                Annuler
              </Button>
              <Button
                variant="primary"
                disabled={!name.trim()}
                onClick={async () => {
                  if (!rename) return;
                  const r = await run("rename", () => api(`/api/saved-searches/${rename.id}`, { method: "PATCH", body: { name: name.trim() } }), "Recherche renommée");
                  if (r) setRename(null);
                }}
              >
                Enregistrer
              </Button>
            </>
          }
        >
          <Field label="Nom">
            <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={120} autoFocus />
          </Field>
        </DialogContent>
      </Dialog>
    </div>
  );
}
