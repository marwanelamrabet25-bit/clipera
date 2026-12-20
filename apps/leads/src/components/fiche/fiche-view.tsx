"use client";

import {
  Ban,
  BellPlus,
  Building2,
  ChevronDown,
  ChevronLeft,
  Contact,
  Globe,
  Handshake,
  ListPlus,
  Loader2,
  MessageSquarePlus,
  MoreHorizontal,
  Phone,
  RefreshCw,
  ScanSearch,
  Sparkles,
  Star,
  Trash2,
  UserMinus,
  UserPlus,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { AiPanel } from "@/components/ai/ai-panel";
import { AddToListDialog } from "@/components/companies/bulk-actions";
import { useCrmMeta } from "@/components/companies/use-crm-meta";
import { FollowUpDialog, InteractionDialog } from "@/components/crm/crm-dialogs";
import { ScoreBadge, StatusBadge, WebsiteBadge } from "@/components/data/badges";
import { Button } from "@/components/ui/button";
import { formatPhone, phoneHref } from "@/domain/normalize/contact";
import { Field, Input } from "@/components/ui/input";
import { Badge, STATUS_DOT } from "@/components/ui/misc";
import {
  Checkbox,
  Dialog,
  DialogContent,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/overlays";
import { ADMIN_STATUS, type FicheData } from "@/domain/companies/fiche";
import { api } from "@/lib/api-client";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import { ContactTab } from "./contact-tab";
import { DigitalTab } from "./digital-tab";
import { OverviewTab } from "./overview-tab";
import { SalesTab } from "./sales-tab";

const TABS = [
  { id: "apercu", label: "Vue d'ensemble", icon: <Building2 /> },
  { id: "contact", label: "Contact", icon: <Contact /> },
  { id: "digital", label: "Digital", icon: <Globe /> },
  { id: "commercial", label: "Commercial", icon: <Handshake /> },
  { id: "ia", label: "IA", icon: <Sparkles /> },
] as const;

export function FicheView({ data, tab, aiConfigured }: { data: FicheData; tab: string; aiConfigured: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const { statuses, lists, reloadLists } = useCrmMeta();
  const { busy, run } = useAction();
  const [logOpen, setLogOpen] = useState(false);
  const [followOpen, setFollowOpen] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [trackedId, setTrackedId] = useState<string | null>(null);
  const c = data.company;
  const p = data.prospect;
  const prospectId = p?.id ?? trackedId;
  const blocked = Boolean(p?.do_not_contact || c.commercial_opposition);
  const current = TABS.some((t) => t.id === tab) ? tab : "apercu";
  const admin = ADMIN_STATUS[c.admin_status] ?? ADMIN_STATUS.unknown!;

  function setTab(next: string) {
    router.replace(next === "apercu" ? pathname : `${pathname}?onglet=${next}`, { scroll: false });
  }

  async function ensureTracked(): Promise<string | null> {
    if (prospectId) return prospectId;
    const r = await run("track", () => api<{ prospects: Record<string, string> }>("/api/prospects", { body: { companyIds: [c.id] } }), "Prospect suivi");
    const id = r?.prospects[c.id] ?? null;
    setTrackedId(id);
    return id;
  }

  async function openLog() {
    if (!(await ensureTracked())) return;
    setLogOpen(true);
  }

  const location = [c.address_line, [c.postal_code, c.city].filter(Boolean).join(" ")].filter(Boolean).join(", ");

  return (
    <div className="mx-auto grid w-full grid-cols-1 max-w-[1400px] gap-4 p-4 sm:p-6">
      <div className="grid gap-3">
        <Link href="/prospects" className="inline-flex w-fit items-center gap-1 text-xs text-subtle hover:text-fg">
          <ChevronLeft className="size-3.5" />
          Prospects
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-xl font-semibold tracking-tight text-fg">{c.name}</h2>
              {p?.is_favorite && <Star className="size-4 fill-warning-soft text-warning-soft" aria-label="Favori" />}
            </div>
            <p className="mt-0.5 text-[13px] text-muted">
              {[c.category_label ?? c.naf_label, location].filter(Boolean).join(" · ") || "Activité et adresse inconnues"}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {p ? <StatusBadge label={p.status?.label ?? "Sans statut"} color={p.status?.color} /> : <StatusBadge label={null} />}
              <ScoreBadge score={c.score} />
              <WebsiteBadge status={c.website_status} />
              {c.admin_status !== "active" && <Badge tone={admin.tone}>{admin.label}</Badge>}
              {c.commercial_opposition && (
                <Badge tone="red">
                  <Ban />
                  Opposé à la prospection (registre)
                </Badge>
              )}
              {p?.do_not_contact && (
                <Badge tone="red">
                  <Ban />
                  Ne plus contacter
                </Badge>
              )}
              {c.siret && <span className="tabular font-mono text-[11px] text-subtle">SIRET {c.siret}</span>}
            </div>
          </div>

          <div className="flex w-full flex-wrap items-center gap-1.5 sm:w-auto">
            {c.phone && !blocked && (
              <Button asChild className="h-10 w-full border-success/30 bg-success-wash text-[14px] text-success-soft hover:bg-success/20 sm:h-8 sm:w-auto sm:text-[13px]">
                <a href={phoneHref(c.phone)}>
                  <Phone />
                  <span className="tabular">Appeler · {formatPhone(c.phone)}</span>
                </a>
              </Button>
            )}
            {!p ? (
              <Button variant="primary" onClick={() => void ensureTracked()} disabled={busy !== null}>
                {busy === "track" ? <Loader2 className="size-4 animate-spin" /> : <UserPlus />}
                Suivre
              </Button>
            ) : (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button disabled={busy !== null}>
                    {busy === "status" ? <Loader2 className="size-4 animate-spin" /> : <span className={cn("size-2 rounded-full", STATUS_DOT[p.status?.color ?? "slate"])} />}
                    {p.status?.label ?? "Statut"}
                    <ChevronDown className="size-3.5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="max-h-80 overflow-y-auto">
                  <DropdownMenuLabel>Changer le statut</DropdownMenuLabel>
                  {statuses.map((s) => (
                    <DropdownMenuItem
                      key={s.id}
                      disabled={s.id === p.status_id}
                      onSelect={() => {
                        if (s.kind === "blocked" && !confirm(`« ${s.label} » marque l'entreprise « Ne plus contacter » et annule ses relances. Continuer ?`)) return;
                        void run("status", () => api(`/api/prospects/${p.id}`, { method: "PATCH", body: { statusId: s.id } }), `Statut : ${s.label}`);
                      }}
                    >
                      <span className={cn("size-2 rounded-full", STATUS_DOT[s.color])} />
                      {s.label}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            <Button onClick={openLog} disabled={busy !== null}>
              <MessageSquarePlus />
              Journaliser
            </Button>
            <Button onClick={() => setFollowOpen(true)} disabled={blocked || busy !== null} title={blocked ? "Contact opposé à la prospection" : undefined}>
              <BellPlus />
              Relance
            </Button>
            <Button onClick={() => setListOpen(true)} disabled={busy !== null}>
              <ListPlus />
              Liste
            </Button>
            {p && (
              <Button
                size="icon"
                variant="ghost"
                aria-label={p.is_favorite ? "Retirer des favoris" : "Ajouter aux favoris"}
                onClick={() => run("fav", () => api(`/api/prospects/${p.id}`, { method: "PATCH", body: { isFavorite: !p.is_favorite } }), p.is_favorite ? "Retiré des favoris" : "Ajouté aux favoris")}
              >
                <Star className={cn(p.is_favorite && "fill-warning-soft text-warning-soft")} />
              </Button>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="icon" variant="ghost" aria-label="Plus d'actions">
                  {busy === "refresh" || busy === "audit" ? <Loader2 className="animate-spin" /> : <MoreHorizontal />}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem
                  disabled={!c.siret}
                  onSelect={() =>
                    run("refresh", () => api<{ updated: boolean; message?: string }>(`/api/companies/${c.id}/refresh`, { method: "POST" }), (r) => (r.updated ? "Fiche revérifiée auprès de SIRENE" : (r.message ?? "Aucune mise à jour")))
                  }
                >
                  <RefreshCw />
                  Revérifier auprès de SIRENE
                </DropdownMenuItem>
                <DropdownMenuItem disabled={!c.website_url} onSelect={() => run("audit", () => api(`/api/companies/${c.id}/audit`, { method: "POST" }), "Analyse du site terminée")}>
                  <ScanSearch />
                  Analyser le site
                </DropdownMenuItem>
                {p && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onSelect={() => {
                        if (!p.do_not_contact && !confirm("Marquer « Ne plus contacter » ? Les relances ouvertes seront annulées.")) return;
                        void run("dnc", () => api(`/api/prospects/${p.id}`, { method: "PATCH", body: { doNotContact: !p.do_not_contact } }), p.do_not_contact ? "Contact de nouveau autorisé" : "Marqué « Ne plus contacter »");
                      }}
                    >
                      <Ban />
                      {p.do_not_contact ? "Autoriser de nouveau le contact" : "Ne plus contacter"}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onSelect={() => {
                        if (!confirm("Ne plus suivre cette entreprise ? Son statut, son journal et ses relances seront supprimés (la fiche reste dans la base).")) return;
                        void run("untrack", () => api(`/api/prospects/${p.id}`, { method: "DELETE" }), "Suivi supprimé");
                      }}
                    >
                      <UserMinus />
                      Ne plus suivre
                    </DropdownMenuItem>
                  </>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem danger onSelect={() => setDeleteOpen(true)}>
                  <Trash2 />
                  Supprimer la fiche (RGPD)
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      <Tabs value={current} onValueChange={setTab}>
        <TabsList>
          {TABS.map((t) => (
            <TabsTrigger key={t.id} value={t.id}>
              {t.icon}
              {t.label}
              {t.id === "commercial" && p && data.followUps.some((f) => f.status === "open") ? <span className="size-1.5 rounded-full bg-primary" /> : null}
            </TabsTrigger>
          ))}
        </TabsList>
        <div className="pt-4">
          <TabsContent value="apercu">
            <OverviewTab data={data} />
          </TabsContent>
          <TabsContent value="contact">
            <ContactTab data={data} aiConfigured={aiConfigured} />
          </TabsContent>
          <TabsContent value="digital">
            <DigitalTab data={data} />
          </TabsContent>
          <TabsContent value="commercial">
            <SalesTab data={data} statuses={statuses} onTrack={() => void ensureTracked()} onLog={openLog} onFollowUp={() => setFollowOpen(true)} onAddToList={() => setListOpen(true)} />
          </TabsContent>
          <TabsContent value="ia">
            <AiPanel
              companyId={c.id}
              prospectId={prospectId}
              doNotContact={blocked}
              aiConfigured={aiConfigured}
              analyses={data.analyses}
              messages={data.messages}
              defaults={{ service: p?.target_service ?? data.settings?.default_service, tone: data.settings?.default_tone }}
              statuses={statuses}
            />
          </TabsContent>
        </div>
      </Tabs>

      <InteractionDialog open={logOpen} onOpenChange={setLogOpen} prospectId={prospectId} statuses={statuses} doNotContact={blocked} onDone={() => router.refresh()} />
      <FollowUpDialog open={followOpen} onOpenChange={setFollowOpen} target={{ prospectId, companyId: c.id }} onDone={() => router.refresh()} />
      <AddToListDialog open={listOpen} onOpenChange={setListOpen} lists={lists} ids={[c.id]} onDone={() => router.refresh()} onCreated={reloadLists} />
      <DeleteDialog open={deleteOpen} onOpenChange={setDeleteOpen} companyId={c.id} name={c.name} />
    </div>
  );
}

function DeleteDialog({ open, onOpenChange, companyId, name }: { open: boolean; onOpenChange: (o: boolean) => void; companyId: string; name: string }) {
  const router = useRouter();
  const [suppress, setSuppress] = useState(true);
  const [reason, setReason] = useState("");
  const [confirmText, setConfirmText] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit() {
    setBusy(true);
    try {
      await api(`/api/companies/${companyId}`, { method: "DELETE", body: { suppress, reason } });
      toast.success("Fiche supprimée");
      onOpenChange(false);
      router.push("/prospects");
      router.refresh();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title="Supprimer la fiche"
        description="Droit d'effacement : la fiche, ses coordonnées, sources, analyses, messages, journal et relances sont supprimés définitivement."
        footer={
          <>
            <Button variant="ghost" onClick={() => onOpenChange(false)}>
              Annuler
            </Button>
            <Button variant="danger" onClick={submit} disabled={busy || confirmText.trim().toLowerCase() !== "supprimer"}>
              {busy && <Loader2 className="size-4 animate-spin" />}
              Supprimer définitivement
            </Button>
          </>
        }
      >
        <div className="grid gap-3">
          <p className="text-[13px] text-fg">{name}</p>
          <label className="flex items-start gap-2 text-[13px] text-muted">
            <Checkbox checked={suppress} onCheckedChange={(v) => setSuppress(v === true)} className="mt-0.5" />
            <span>
              Ajouter ses identifiants (SIRET, téléphone, e-mail, domaine) à la liste d&apos;opposition pour qu&apos;elle ne soit plus jamais collectée. Recommandé en cas de demande de
              suppression.
            </span>
          </label>
          <Field label="Motif (facultatif)">
            <Input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} placeholder="ex. Demande de suppression reçue par e-mail" />
          </Field>
          <Field label="Tapez « supprimer » pour confirmer">
            <Input value={confirmText} onChange={(e) => setConfirmText(e.target.value)} />
          </Field>
        </div>
      </DialogContent>
    </Dialog>
  );
}
