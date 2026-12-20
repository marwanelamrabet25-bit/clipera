"use client";

import { BellPlus, Check, Clock, History, ListPlus, Loader2, MessageSquarePlus, MoreHorizontal, Trash2, UserPlus, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { StatusOption } from "@/components/companies/use-crm-meta";
import { Button } from "@/components/ui/button";
import { Field, NativeSelect, Textarea } from "@/components/ui/input";
import { Badge, Card, CardHeader, EmptyState } from "@/components/ui/misc";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger, Switch } from "@/components/ui/overlays";
import type { FicheData } from "@/domain/companies/fiche";
import { useNow } from "@/lib/use-now";
import { FOLLOW_UP_TYPES, INTERACTION_TYPES, labelOf, OUTCOMES } from "@/domain/crm/labels";
import { SERVICES } from "@/domain/messages/options";
import { api } from "@/lib/api-client";
import { atHour, useAction } from "@/lib/use-action";
import { cn, formatDateTime, relativeTime } from "@/lib/utils";

const PRIORITIES = [
  { id: 0, label: "Aucune" },
  { id: 1, label: "Basse" },
  { id: 2, label: "Moyenne" },
  { id: 3, label: "Haute" },
];

export function SalesTab({
  data,
  statuses,
  onTrack,
  onLog,
  onFollowUp,
  onAddToList,
}: {
  data: FicheData;
  statuses: StatusOption[];
  onTrack: () => void;
  onLog: () => void;
  onFollowUp: () => void;
  onAddToList: () => void;
}) {
  const { busy, run } = useAction();
  const p = data.prospect;
  const [notes, setNotes] = useState(p?.notes ?? "");
  const [prevNotes, setPrevNotes] = useState(p?.notes ?? "");
  if (prevNotes !== (p?.notes ?? "")) {
    setPrevNotes(p?.notes ?? "");
    setNotes(p?.notes ?? "");
  }
  const now = useNow();

  if (!p) {
    return (
      <Card>
        <EmptyState
          icon={<UserPlus />}
          title="Entreprise non suivie"
          description="Suivez cette entreprise pour lui attribuer un statut, journaliser vos échanges, planifier des relances et l'ajouter à des listes."
          action={
            <Button variant="primary" onClick={onTrack}>
              <UserPlus />
              Suivre ce prospect
            </Button>
          }
        />
      </Card>
    );
  }

  const patch = (body: Record<string, unknown>, msg: string) => run("patch", () => api(`/api/prospects/${p.id}`, { method: "PATCH", body }), msg);
  const open = data.followUps.filter((f) => f.status === "open");
  const closed = data.followUps.filter((f) => f.status !== "open").reverse();
  const blocked = p.do_not_contact || data.company.commercial_opposition;

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="grid content-start gap-4">
        <Card>
          <CardHeader
            title="Journal des interactions"
            description="Appels, messages, rendez-vous et notes, du plus récent au plus ancien."
            actions={
              <Button size="sm" variant="primary" onClick={onLog}>
                <MessageSquarePlus />
                Journaliser
              </Button>
            }
          />
          {data.interactions.length ? (
            <ol className="divide-y divide-line">
              {data.interactions.map((i) => (
                <li key={i.id} className="group flex gap-3 px-4 py-3">
                  <div className="mt-1 size-2 shrink-0 rounded-full bg-primary" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone="outline">{labelOf(INTERACTION_TYPES, i.type)}</Badge>
                      {i.direction === "inbound" && <Badge tone="violet">Entrant</Badge>}
                      {i.outcome && <Badge tone={i.outcome === "interested" || i.outcome === "meeting_booked" ? "green" : i.outcome === "not_interested" ? "red" : "neutral"}>{labelOf(OUTCOMES, i.outcome)}</Badge>}
                      {i.ai_message_id && <Badge tone="blue">Message préparé</Badge>}
                      <span className="text-xs text-subtle" title={formatDateTime(i.occurred_at)}>
                        {formatDateTime(i.occurred_at)}
                      </span>
                    </div>
                    <p className="mt-1 text-[13px] text-fg">{i.summary}</p>
                    {i.note && <p className="mt-0.5 whitespace-pre-wrap text-xs leading-relaxed text-muted">{i.note}</p>}
                    {i.next_action && (
                      <p className="mt-1 text-xs text-primary-soft">
                        Prochaine action : {i.next_action}
                        {i.next_action_at ? ` — ${formatDateTime(i.next_action_at)}` : ""}
                      </p>
                    )}
                  </div>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                    aria-label="Supprimer l'interaction"
                    onClick={() => {
                      if (confirm("Supprimer cette interaction du journal ?")) void run(`del-${i.id}`, () => api(`/api/interactions/${i.id}`, { method: "DELETE" }), "Interaction supprimée");
                    }}
                  >
                    <Trash2 />
                  </Button>
                </li>
              ))}
            </ol>
          ) : (
            <p className="px-4 py-8 text-center text-xs text-subtle">Aucune interaction journalisée.</p>
          )}
        </Card>

        <Card>
          <CardHeader
            title="Relances"
            description={`${open.length} ouverte(s) · limite de ${data.settings?.followup_max_count ?? 3} relances par prospect`}
            actions={
              <Button size="sm" onClick={onFollowUp} disabled={blocked}>
                <BellPlus />
                Planifier
              </Button>
            }
          />
          {blocked && <p className="mx-4 mt-3 rounded-md bg-danger-wash px-3 py-2 text-xs text-danger-soft">Contact opposé à la prospection : aucune relance possible, les relances ouvertes ont été annulées.</p>}
          {data.followUps.length ? (
            <ul className="divide-y divide-line">
              {[...open, ...closed].map((f) => {
                const overdue = now !== null && f.status === "open" && new Date(f.due_at).getTime() < now;
                return (
                  <li key={f.id} className="flex items-center gap-3 px-4 py-2.5">
                    <Clock className={cn("size-4 shrink-0", overdue ? "text-danger-soft" : f.status === "open" ? "text-primary-soft" : "text-subtle")} />
                    <div className="min-w-0 flex-1">
                      <p className={cn("truncate text-[13px]", f.status === "open" ? "text-fg" : "text-subtle line-through")}>{f.title}</p>
                      <p className={cn("text-xs", overdue ? "text-danger-soft" : "text-subtle")}>
                        {labelOf(FOLLOW_UP_TYPES, f.type)} · {formatDateTime(f.due_at)} {f.status === "open" ? `(${relativeTime(f.due_at)})` : f.status === "done" ? "· faite" : "· annulée"}
                      </p>
                    </div>
                    {f.status === "open" && (
                      <Button size="sm" variant="ghost" onClick={() => run(`done-${f.id}`, () => api(`/api/follow-ups/${f.id}`, { method: "PATCH", body: { status: "done" } }), "Relance terminée")} disabled={busy !== null}>
                        {busy === `done-${f.id}` ? <Loader2 className="size-4 animate-spin" /> : <Check />}
                        Fait
                      </Button>
                    )}
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button size="icon-sm" variant="ghost" aria-label="Actions">
                          <MoreHorizontal />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent>
                        {f.status === "open" ? (
                          <>
                            {[
                              { l: "Reporter à demain", d: 1 },
                              { l: "Reporter de 3 jours", d: 3 },
                              { l: "Reporter d'une semaine", d: 7 },
                            ].map((o) => (
                              <DropdownMenuItem key={o.d} onSelect={() => run(`r-${f.id}`, () => api(`/api/follow-ups/${f.id}`, { method: "PATCH", body: { dueAt: atHour(o.d).toISOString() } }), "Relance reportée")}>
                                {o.l}
                              </DropdownMenuItem>
                            ))}
                            <DropdownMenuItem onSelect={() => run(`c-${f.id}`, () => api(`/api/follow-ups/${f.id}`, { method: "PATCH", body: { status: "cancelled" } }), "Relance annulée")}>
                              <X />
                              Annuler la relance
                            </DropdownMenuItem>
                          </>
                        ) : (
                          <DropdownMenuItem disabled={blocked} onSelect={() => run(`o-${f.id}`, () => api(`/api/follow-ups/${f.id}`, { method: "PATCH", body: { status: "open" } }), "Relance rouverte")}>
                            Rouvrir
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuSeparator />
                        <DropdownMenuItem danger onSelect={() => run(`d-${f.id}`, () => api(`/api/follow-ups/${f.id}`, { method: "DELETE" }), "Relance supprimée")}>
                          <Trash2 />
                          Supprimer
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="px-4 py-8 text-center text-xs text-subtle">Aucune relance planifiée.</p>
          )}
        </Card>
      </div>

      <div className="grid content-start gap-4">
        <Card>
          <CardHeader title="Qualification" />
          <div className="grid gap-3 p-4">
            <Field label="Statut">
              <NativeSelect value={p.status_id ?? ""} onChange={(e) => patch({ statusId: e.target.value || null }, "Statut mis à jour")} disabled={busy === "patch"}>
                <option value="">Sans statut</option>
                {statuses.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Priorité">
              <NativeSelect value={p.priority} onChange={(e) => patch({ priority: Number(e.target.value) }, "Priorité mise à jour")} disabled={busy === "patch"}>
                {PRIORITIES.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.label}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Service ciblé">
              <NativeSelect value={p.target_service ?? ""} onChange={(e) => patch({ targetService: e.target.value || null }, "Service ciblé mis à jour")} disabled={busy === "patch"}>
                <option value="">Non défini</option>
                {SERVICES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <label className="flex items-start justify-between gap-3 rounded-md border border-line px-3 py-2">
              <span>
                <span className="block text-[13px] text-fg">Ne plus contacter</span>
                <span className="block text-xs text-subtle">Opposition exprimée : annule les relances et bloque les messages.</span>
              </span>
              <Switch
                checked={p.do_not_contact}
                disabled={busy === "patch"}
                onCheckedChange={(v) => {
                  if (v && !confirm("Marquer « Ne plus contacter » ? Les relances ouvertes seront annulées.")) return;
                  void patch({ doNotContact: v }, v ? "Marqué « Ne plus contacter »" : "Contact de nouveau autorisé");
                }}
              />
            </label>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Notes"
            actions={
              notes !== (p.notes ?? "") && (
                <Button size="sm" variant="primary" onClick={() => patch({ notes }, "Notes enregistrées")} disabled={busy === "patch"}>
                  Enregistrer
                </Button>
              )
            }
          />
          <div className="p-4">
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={6} maxLength={20000} placeholder="Notes internes sur ce prospect (jamais transmises)…" />
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Listes"
            actions={
              <Button size="sm" variant="ghost" onClick={onAddToList}>
                <ListPlus />
                Ajouter
              </Button>
            }
          />
          <div className="p-4">
            {data.lists.length ? (
              <ul className="grid gap-1.5">
                {data.lists.map((l) => (
                  <li key={l.id} className="flex items-center justify-between gap-2 text-[13px]">
                    <Link href={`/lists/${l.id}`} className="truncate text-fg hover:underline">
                      {l.name}
                    </Link>
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      aria-label={`Retirer de ${l.name}`}
                      onClick={() => run(`rm-${l.id}`, () => api(`/api/lists/${l.id}/items`, { method: "DELETE", body: { prospectIds: [p.id] } }), "Retiré de la liste")}
                    >
                      <X />
                    </Button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-subtle">Dans aucune liste.</p>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="Historique des statuts" />
          <div className="p-4">
            {data.history.length ? (
              <ol className="grid gap-2">
                {data.history.map((h) => (
                  <li key={h.id} className="flex items-start gap-2 text-xs">
                    <History className="mt-0.5 size-3.5 shrink-0 text-subtle" />
                    <span className="text-muted">
                      <span className="text-fg">{h.from_label ?? "Sans statut"}</span> → <span className="text-fg">{h.to_label ?? "Sans statut"}</span>
                      <span className="block text-subtle">{formatDateTime(h.changed_at)}</span>
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-xs text-subtle">Aucun changement de statut.</p>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
