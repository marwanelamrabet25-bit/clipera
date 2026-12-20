"use client";

import { Ban, Download, Flag, ListPlus, Loader2, Sparkles, Star, UserPlus, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, Input, NativeSelect } from "@/components/ui/input";
import { Dialog, DialogContent, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/overlays";
import { STATUS_DOT } from "@/components/ui/misc";
import { api } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { ExportDialog, type ExportScope } from "./export-dialog";
import { useCrmMeta } from "./use-crm-meta";

/** Barre d'actions groupées sur une sélection d'entreprises. */
export function BulkActions({ ids, onDone, onClear, exportScope }: { ids: string[]; onDone: () => void; onClear: () => void; exportScope?: ExportScope }) {
  const { statuses, lists, reloadLists } = useCrmMeta();
  const [busy, setBusy] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [confirmBlock, setConfirmBlock] = useState(false);
  const [confirmFind, setConfirmFind] = useState(false);
  const FIND_MAX = 20;

  /** Recherche IA des numéros manquants, une entreprise à la fois (jamais en parallèle). */
  async function findPhones() {
    const batch = ids.slice(0, FIND_MAX);
    const t = toast.loading(`Recherche des numéros… 0/${batch.length}`);
    let found = 0;
    let skipped = 0;
    setBusy(true);
    try {
      for (let i = 0; i < batch.length; i++) {
        try {
          const r = await api<{ skipped?: string; phones?: unknown[] }>(`/api/companies/${batch[i]}/find-contact`, { body: { skipIfPhone: true } });
          if (r.skipped) skipped++;
          else if (r.phones?.length) found++;
        } catch (e) {
          const err = e as Error & { code?: string; status?: number };
          // IA non configurée, clé refusée ou quota : inutile de continuer.
          if (err.status === 503 || err.status === 502 || err.status === 429) {
            toast.error(err.message, { id: t });
            return;
          }
        }
        toast.loading(`Recherche des numéros… ${i + 1}/${batch.length} (${found} trouvé(s))`, { id: t });
      }
      toast.success(`${found} numéro(s) trouvé(s) avec source sur ${batch.length - skipped} recherche(s)${skipped ? ` · ${skipped} avaient déjà un téléphone` : ""}`, { id: t });
      onDone();
    } finally {
      setBusy(false);
    }
  }

  async function run(label: string, body: Record<string, unknown>, url = "/api/prospects/bulk") {
    setBusy(true);
    try {
      const r = await api<{ count?: number }>(url, { body: { companyIds: ids, ...body } });
      toast.success(`${label} (${r.count ?? ids.length})`);
      onDone();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (!ids.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-primary-line bg-primary-wash/60 px-2 py-1.5 animate-fade-in">
      <span className="px-1.5 text-[13px] font-medium text-fg">
        {ids.length} sélectionnée{ids.length > 1 ? "s" : ""}
      </span>
      <Button size="sm" variant="secondary" disabled={busy} onClick={() => run("Ajoutées au suivi", {}, "/api/prospects")}>
        {busy ? <Loader2 className="size-3.5 animate-spin" /> : <UserPlus className="size-3.5" />}
        Suivre
      </Button>
      <Button size="sm" variant="secondary" disabled={busy} onClick={() => setListOpen(true)}>
        <ListPlus className="size-3.5" />
        Ajouter à une liste
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button size="sm" variant="secondary" disabled={busy}>
            <Flag className="size-3.5" />
            Statut
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="max-h-80 overflow-y-auto">
          <DropdownMenuLabel>Changer le statut</DropdownMenuLabel>
          {statuses.map((s) => (
            <DropdownMenuItem key={s.id} onSelect={() => run(`Statut « ${s.label} » appliqué`, { action: "status", statusId: s.id })}>
              <span className={cn("size-2 rounded-full", STATUS_DOT[s.color])} />
              {s.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <Button size="sm" variant="secondary" disabled={busy} onClick={() => setConfirmFind(true)}>
        <Sparkles className="size-3.5" />
        Trouver les numéros (IA)
      </Button>
      <Button size="sm" variant="ghost" disabled={busy} onClick={() => run("Ajoutées aux favoris", { action: "favorite", value: true })}>
        <Star className="size-3.5" />
        Favori
      </Button>
      {exportScope && (
        <Button size="sm" variant="ghost" onClick={() => setExportOpen(true)}>
          <Download className="size-3.5" />
          Exporter
        </Button>
      )}
      <Button size="sm" variant="danger-ghost" disabled={busy} onClick={() => setConfirmBlock(true)}>
        <Ban className="size-3.5" />
        Ne plus contacter
      </Button>
      <Button size="icon-sm" variant="ghost" className="ml-auto" onClick={onClear} aria-label="Désélectionner">
        <X className="size-4" />
      </Button>

      <AddToListDialog open={listOpen} onOpenChange={setListOpen} lists={lists} onCreated={reloadLists} ids={ids} onDone={onDone} />
      {exportScope && <ExportDialog open={exportOpen} onOpenChange={setExportOpen} scope={{ ...exportScope, ids }} />}
      <Dialog open={confirmFind} onOpenChange={setConfirmFind}>
        <DialogContent
          title="Chercher les numéros manquants avec l'IA ?"
          description={`Recherche web pour ${Math.min(ids.length, FIND_MAX)} entreprise(s)${ids.length > FIND_MAX ? ` (les ${FIND_MAX} premières de la sélection)` : ""}, une à la fois (environ 30 s chacune). Celles qui ont déjà un téléphone ou qui sont opposées à la prospection sont ignorées. Un numéro n'est enregistré que s'il figure sur une page citée, avec la mention « non vérifié ». Coût : quelques centimes par entreprise, facturés sur votre compte Anthropic.`}
          footer={
            <>
              <Button variant="ghost" onClick={() => setConfirmFind(false)}>
                Annuler
              </Button>
              <Button
                onClick={() => {
                  setConfirmFind(false);
                  void findPhones();
                }}
              >
                Lancer la recherche
              </Button>
            </>
          }
        />
      </Dialog>
      <Dialog open={confirmBlock} onOpenChange={setConfirmBlock}>
        <DialogContent
          title="Marquer « Ne plus contacter » ?"
          description="Ces entreprises seront exclues des messages et relances. Les relances ouvertes seront annulées. Vous pourrez revenir sur ce choix depuis chaque fiche."
          footer={
            <>
              <Button variant="ghost" onClick={() => setConfirmBlock(false)}>
                Annuler
              </Button>
              <Button
                variant="danger"
                onClick={() => {
                  setConfirmBlock(false);
                  void run("Marquées « Ne plus contacter »", { action: "do_not_contact", value: true });
                }}
              >
                Confirmer
              </Button>
            </>
          }
        />
      </Dialog>
    </div>
  );
}

export function AddToListDialog({
  open,
  onOpenChange,
  lists,
  ids,
  onDone,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  lists: { id: string; name: string }[];
  ids: string[];
  onDone: () => void;
  onCreated: () => void;
}) {
  const [listId, setListId] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit() {
    setBusy(true);
    try {
      let target = listId;
      if (!target) {
        if (!name.trim()) throw new Error("Choisissez une liste ou saisissez un nom.");
        const r = await api<{ list: { id: string } }>("/api/lists", { body: { name: name.trim() } });
        target = r.list.id;
        onCreated();
      }
      const r = await api<{ added: number }>(`/api/lists/${target}/items`, { body: { companyIds: ids } });
      toast.success(`${r.added} entreprise(s) dans la liste (sans doublon)`);
      onOpenChange(false);
      setName("");
      onDone();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title="Ajouter à une liste"
        description={`${ids.length} entreprise(s). Une entreprise déjà présente n'est pas ajoutée deux fois.`}
        footer={
          <>
            <Button variant="ghost" onClick={() => onOpenChange(false)}>
              Annuler
            </Button>
            <Button onClick={submit} disabled={busy}>
              {busy && <Loader2 className="size-4 animate-spin" />}
              Ajouter
            </Button>
          </>
        }
      >
        <div className="grid gap-3">
          <Field label="Liste existante">
            <NativeSelect value={listId} onChange={(e) => setListId(e.target.value)}>
              <option value="">— Nouvelle liste —</option>
              {lists.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </NativeSelect>
          </Field>
          {!listId && (
            <Field label="Nom de la nouvelle liste">
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="ex. Restaurants Lyon sans site" maxLength={80} autoFocus />
            </Field>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
