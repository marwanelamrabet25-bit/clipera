"use client";

import { AlarmClock, BellPlus, Check, Mail, MoreHorizontal, Phone, Sparkles, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { CompanyPicker, type PickedCompany } from "@/components/companies/company-picker";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/input";
import { Badge, Card, EmptyState } from "@/components/ui/misc";
import { Dialog, DialogContent, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger, Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/overlays";
import { FOLLOW_UP_TYPES, labelOf } from "@/domain/crm/labels";
import { api } from "@/lib/api-client";
import { atHour, useAction } from "@/lib/use-action";
import { cn, formatDate, formatDateTime, formatTime } from "@/lib/utils";
import { FollowUpDialog } from "./crm-dialogs";
import type { FollowUpItem } from "@/domain/crm/types";

export type { FollowUpItem };


type Bucket = "overdue" | "today" | "upcoming" | "done";

export function FollowUpsView({ items, now, initialTab, maxCount }: { items: FollowUpItem[]; now: number; initialTab: Bucket; maxCount: number }) {
  const router = useRouter();
  const [tab, setTab] = useState<Bucket>(initialTab);
  const [pickOpen, setPickOpen] = useState(false);
  const [picked, setPicked] = useState<PickedCompany | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const buckets = useMemo(() => {
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    const end = new Date(now);
    end.setHours(23, 59, 59, 999);
    const b: Record<Bucket, FollowUpItem[]> = { overdue: [], today: [], upcoming: [], done: [] };
    for (const i of items) {
      const t = new Date(i.dueAt).getTime();
      if (i.status !== "open") b.done.push(i);
      else if (t < start.getTime()) b.overdue.push(i);
      else if (t <= end.getTime()) b.today.push(i);
      else b.upcoming.push(i);
    }
    b.done.sort((a, c) => new Date(c.completedAt ?? c.dueAt).getTime() - new Date(a.completedAt ?? a.dueAt).getTime());
    return b;
  }, [items, now]);

  const tabs: { id: Bucket; label: string; tone?: string }[] = [
    { id: "today", label: "Aujourd'hui" },
    { id: "overdue", label: "En retard", tone: "text-danger-soft" },
    { id: "upcoming", label: "À venir" },
    { id: "done", label: "Terminées" },
  ];

  return (
    <div className="mx-auto grid w-full grid-cols-1 max-w-[1200px] gap-4 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-muted">
          Limite : {maxCount} relances par prospect (modifiable dans les paramètres). Les contacts opposés à la prospection ne peuvent pas être relancés.
        </p>
        <Button variant="primary" onClick={() => setPickOpen(true)}>
          <BellPlus />
          Nouvelle relance
        </Button>
      </div>

      <Tabs value={tab} onValueChange={(v) => setTab(v as Bucket)}>
        <TabsList>
          {tabs.map((t) => (
            <TabsTrigger key={t.id} value={t.id}>
              <span className={cn(buckets[t.id].length && t.tone)}>{t.label}</span>
              <span className="tabular rounded bg-overlay px-1.5 text-[11px] text-muted">{buckets[t.id].length}</span>
            </TabsTrigger>
          ))}
        </TabsList>
        {tabs.map((t) => (
          <TabsContent key={t.id} value={t.id} className="pt-4">
            {buckets[t.id].length ? (
              <Card>
                <ul className="divide-y divide-line">
                  {buckets[t.id].map((i) => (
                    <Row key={i.id} item={i} bucket={t.id} />
                  ))}
                </ul>
              </Card>
            ) : (
              <Card>
                <EmptyState
                  icon={<AlarmClock />}
                  title={t.id === "today" ? "Rien de prévu aujourd'hui" : t.id === "overdue" ? "Aucune relance en retard" : t.id === "upcoming" ? "Aucune relance à venir" : "Aucune relance terminée"}
                  description={t.id === "done" ? "Les relances faites ou annulées des 60 derniers jours apparaissent ici." : "Planifiez des relances depuis une fiche, le journal d'interactions ou le bouton « Nouvelle relance »."}
                />
              </Card>
            )}
          </TabsContent>
        ))}
      </Tabs>

      <Dialog open={pickOpen} onOpenChange={setPickOpen}>
        <DialogContent
          title="Nouvelle relance"
          description="Choisissez l'entreprise à relancer."
          footer={
            <>
              <Button variant="ghost" onClick={() => setPickOpen(false)}>
                Annuler
              </Button>
              <Button
                variant="primary"
                disabled={!picked}
                onClick={() => {
                  setPickOpen(false);
                  setCreateOpen(true);
                }}
              >
                Continuer
              </Button>
            </>
          }
        >
          <Field label="Entreprise">
            <CompanyPicker value={picked} onChange={setPicked} />
          </Field>
        </DialogContent>
      </Dialog>
      <FollowUpDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        target={picked ? { prospectId: picked.prospectId, companyId: picked.id } : null}
        defaults={picked ? { title: `Relancer ${picked.name}` } : undefined}
        onDone={() => {
          setPicked(null);
          router.refresh();
        }}
      />
    </div>
  );
}

function Row({ item: i, bucket }: { item: FollowUpItem; bucket: Bucket }) {
  const { busy, run } = useAction();
  const patch = (body: Record<string, unknown>, msg: string) => run(i.id, () => api(`/api/follow-ups/${i.id}`, { method: "PATCH", body }), msg);
  return (
    <li className="flex flex-wrap items-center gap-3 px-4 py-3">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <Link href={`/prospects/${i.companyId}?onglet=commercial`} className="truncate text-[13px] font-medium text-fg hover:underline">
            {i.company}
          </Link>
          {i.city && <span className="text-xs text-subtle">{i.city}</span>}
          <Badge tone="outline">{labelOf(FOLLOW_UP_TYPES, i.type)}</Badge>
          {i.sequence > 1 && <Badge tone="neutral">Relance n° {i.sequence}</Badge>}
          {i.statusLabel && <Badge tone="blue">{i.statusLabel}</Badge>}
          {i.doNotContact && <Badge tone="red">Ne plus contacter</Badge>}
        </div>
        <p className={cn("mt-0.5 text-[13px]", i.status === "open" ? "text-muted" : "text-subtle line-through")}>{i.title}</p>
        {i.notes && <p className="mt-0.5 line-clamp-2 text-xs text-subtle">{i.notes}</p>}
        <p className={cn("mt-0.5 text-xs", bucket === "overdue" ? "text-danger-soft" : "text-subtle")}>
          {bucket === "done"
            ? `${i.status === "done" ? "Faite" : "Annulée"}${i.completedAt ? ` le ${formatDateTime(i.completedAt)}` : ""} · prévue le ${formatDate(i.dueAt)}`
            : bucket === "today"
              ? `Aujourd'hui à ${formatTime(i.dueAt)}`
              : formatDateTime(i.dueAt)}
        </p>
      </div>
      <div className="flex items-center gap-1">
        {i.phone && bucket !== "done" && (
          <Button asChild size="icon-sm" variant="ghost" aria-label={`Appeler ${i.company}`}>
            <a href={`tel:${i.phone}`}>
              <Phone />
            </a>
          </Button>
        )}
        {i.email && bucket !== "done" && (
          <Button asChild size="icon-sm" variant="ghost" aria-label={`Écrire à ${i.company}`}>
            <a href={`mailto:${i.email}`}>
              <Mail />
            </a>
          </Button>
        )}
        {bucket !== "done" && !i.doNotContact && (
          <Button asChild size="sm" variant="ghost">
            <Link href={`/prospects/${i.companyId}?onglet=ia`}>
              <Sparkles />
              Message
            </Link>
          </Button>
        )}
        {i.status === "open" && (
          <Button size="sm" onClick={() => patch({ status: "done" }, "Relance terminée")} disabled={busy !== null}>
            <Check />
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
            {i.status === "open" ? (
              <>
                <DropdownMenuItem onSelect={() => patch({ dueAt: atHour(1).toISOString() }, "Reportée à demain")}>Reporter à demain</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => patch({ dueAt: atHour(3).toISOString() }, "Reportée de 3 jours")}>Reporter de 3 jours</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => patch({ dueAt: atHour(7).toISOString() }, "Reportée d'une semaine")}>Reporter d&apos;une semaine</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => patch({ status: "cancelled" }, "Relance annulée")}>
                  <X />
                  Annuler
                </DropdownMenuItem>
              </>
            ) : (
              <DropdownMenuItem disabled={i.doNotContact} onSelect={() => patch({ status: "open" }, "Relance rouverte")}>
                Rouvrir
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem danger onSelect={() => run(i.id, () => api(`/api/follow-ups/${i.id}`, { method: "DELETE" }), "Relance supprimée")}>
              <Trash2 />
              Supprimer
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </li>
  );
}
