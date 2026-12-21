"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Merge, Trash2, UserPlus } from "lucide-react";
import { createClientRecord, deleteClient, mergeClients, updateClient, type ClientInput } from "@/app/admin/actions/clients";
import { searchClients } from "@/app/admin/actions/bookings";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, FormError, Input, Textarea } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { formatPhone } from "@/lib/phone";

type ClientData = { id: string; first_name: string; last_name: string; email: string | null; phone: string | null; notes: string | null };

function Fields({ v, set, errors }: { v: ClientInput; set: (k: keyof ClientInput, value: string) => void; errors: Record<string, string> }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <Field label="Prénom" htmlFor="cl-first" error={errors.firstName}>
        <Input id="cl-first" value={v.firstName} onChange={(e) => set("firstName", e.target.value)} aria-invalid={!!errors.firstName} />
      </Field>
      <Field label="Nom" htmlFor="cl-last" error={errors.lastName}>
        <Input id="cl-last" value={v.lastName} onChange={(e) => set("lastName", e.target.value)} aria-invalid={!!errors.lastName} />
      </Field>
      <Field label="Téléphone" htmlFor="cl-phone" optional error={errors.phone}>
        <Input id="cl-phone" type="tel" inputMode="tel" value={v.phone} onChange={(e) => set("phone", e.target.value)} aria-invalid={!!errors.phone} />
      </Field>
      <Field label="E-mail" htmlFor="cl-email" optional error={errors.email}>
        <Input id="cl-email" type="email" inputMode="email" autoCapitalize="none" value={v.email} onChange={(e) => set("email", e.target.value)} aria-invalid={!!errors.email} />
      </Field>
      <Field label="Notes" htmlFor="cl-notes" optional hint="Visibles uniquement par toi." className="col-span-2">
        <Textarea id="cl-notes" rows={3} maxLength={2000} value={v.notes} onChange={(e) => set("notes", e.target.value)} />
      </Field>
    </div>
  );
}

function useClientForm(initial: ClientInput) {
  const [v, setV] = useState<ClientInput>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (k: keyof ClientInput, value: string) => {
    setV((s) => ({ ...s, [k]: value }));
    setErrors((e) => ({ ...e, [k]: "" }));
  };
  return { v, set, errors, setErrors };
}

export function ClientEditForm({ client }: { client: ClientData }) {
  const initial: ClientInput = { firstName: client.first_name, lastName: client.last_name, phone: client.phone ? formatPhone(client.phone) : "", email: client.email ?? "", notes: client.notes ?? "" };
  const { v, set, errors, setErrors } = useClientForm(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const toast = useToast();
  const dirty = JSON.stringify(v) !== JSON.stringify(initial);
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await updateClient(client.id, v);
          if (r.ok) toast.success(r.message ?? "Fiche mise à jour");
          else {
            setErrors(r.fieldErrors ?? {});
            setError(r.error);
          }
        });
      }}
      noValidate
    >
      <Fields v={v} set={set} errors={errors} />
      <FormError message={error} />
      <div className="flex justify-end">
        <Button type="submit" variant="primary" disabled={!dirty} loading={pending}>Enregistrer</Button>
      </div>
    </form>
  );
}

export function NewClientButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button icon={<UserPlus className="size-4" />} onClick={() => setOpen(true)}>Nouvelle fiche</Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Nouvelle fiche client">
        {open && <NewClientForm onDone={() => setOpen(false)} />}
      </Dialog>
    </>
  );
}

function NewClientForm({ onDone }: { onDone: () => void }) {
  const { v, set, errors, setErrors } = useClientForm({ firstName: "", lastName: "", phone: "", email: "", notes: "" });
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <form
      className="space-y-4 pt-1"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await createClientRecord(v);
          if (r.ok && r.data) {
            onDone();
            router.push(`/admin/clients/${r.data.id}`);
          } else if (!r.ok) {
            setErrors(r.fieldErrors ?? {});
            setError(r.error);
          }
        });
      }}
    >
      <Fields v={v} set={set} errors={errors} />
      <FormError message={error} />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onDone}>Annuler</Button>
        <Button type="submit" variant="primary" loading={pending}>Créer la fiche</Button>
      </div>
    </form>
  );
}

/** Fusion explicite : l'autre fiche est supprimée, ses rendez-vous rattachés à celle-ci. */
export function MergeButton({ keep, other }: { keep: ClientData; other?: ClientData | null }) {
  const [open, setOpen] = useState(Boolean(other));
  const [target, setTarget] = useState<ClientData | null>(other ?? null);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<ClientData[]>([]);
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  const seq = useRef(0);
  useEffect(() => {
    if (q.trim().length < 2) return;
    const n = ++seq.current;
    const t = setTimeout(async () => {
      const r = await searchClients(q).catch(() => []);
      if (n === seq.current) setHits(r.filter((c) => c.id !== keep.id).map((c) => ({ ...c, notes: null })));
    }, 250);
    return () => clearTimeout(t);
  }, [q, keep.id]);

  const close = () => {
    setOpen(false);
    if (other) router.replace(`/admin/clients/${keep.id}`);
  };
  const line = (c: ClientData) => [c.phone ? formatPhone(c.phone) : null, c.email].filter(Boolean).join(" · ") || "Aucune coordonnée";

  return (
    <>
      <Button variant="ghost" icon={<Merge className="size-4" />} onClick={() => setOpen(true)}>Fusionner avec une autre fiche</Button>
      <Dialog open={open} onClose={close} title="Fusionner deux fiches" description="Rien n'est fusionné automatiquement. Vérifie qu'il s'agit bien de la même personne." size="md">
        <div className="space-y-4">
          {!target ? (
            <>
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Chercher l'autre fiche" aria-label="Chercher l'autre fiche" autoFocus />
              <ul className="divide-y divide-line overflow-hidden rounded-sm border border-line">
                {q.trim().length >= 2 && hits.length === 0 && <li className="px-3 py-2.5 text-[13px] text-fg-3">Aucune fiche trouvée.</li>}
                {hits.map((c) => (
                  <li key={c.id}>
                    <button type="button" onClick={() => setTarget(c)} className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left text-sm hover:bg-raised">
                      <span className="text-fg">{c.first_name} {c.last_name}</span>
                      <span className="truncate text-[13px] text-fg-3">{line(c)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-sm border border-blue-line p-3">
                  <p className="eyebrow mb-1">Conservée</p>
                  <p className="text-sm font-medium text-fg">{keep.first_name} {keep.last_name}</p>
                  <p className="text-[13px] text-fg-3">{line(keep)}</p>
                </div>
                <div className="rounded-sm border border-line-strong p-3">
                  <p className="eyebrow mb-1">Supprimée</p>
                  <p className="text-sm font-medium text-fg">{target.first_name} {target.last_name}</p>
                  <p className="text-[13px] text-fg-3">{line(target)}</p>
                </div>
              </div>
              <p className="text-[13px] text-fg-3">Les rendez-vous de la fiche supprimée passent sur la fiche conservée. Les coordonnées manquantes sont complétées, les notes réunies.</p>
              <div className="flex justify-end gap-2">
                <Button variant="ghost" onClick={() => (other ? close() : setTarget(null))}>Retour</Button>
                <Button
                  variant="primary"
                  loading={pending}
                  onClick={() =>
                    start(async () => {
                      const r = await mergeClients(keep.id, target.id);
                      if (r.ok) {
                        toast.success(r.message ?? "Fiches fusionnées");
                        setOpen(false);
                        router.replace(`/admin/clients/${keep.id}`);
                      } else toast.error(r.error);
                    })
                  }
                >
                  Fusionner
                </Button>
              </div>
            </>
          )}
        </div>
      </Dialog>
    </>
  );
}

export function DeleteClientButton({ clientId, name }: { clientId: string; name: string }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <>
      <Button variant="danger" icon={<Trash2 className="size-4" />} onClick={() => setOpen(true)}>Supprimer la fiche</Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        size="sm"
        title={`Supprimer la fiche de ${name} ?`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>Retour</Button>
            <Button
              variant="accent"
              loading={pending}
              onClick={() =>
                start(async () => {
                  const r = await deleteClient(clientId);
                  if (r && !r.ok) setError(r.error);
                })
              }
            >
              Supprimer définitivement
            </Button>
          </>
        }
      >
        <div className="space-y-3 text-sm text-fg-2">
          <p>Nom, téléphone, e-mail, notes et adresses sont effacés. Les rendez-vous passés restent dans les statistiques, sans aucune donnée personnelle.</p>
          <p className="text-[13px] text-fg-3">À utiliser pour une demande d&apos;effacement (RGPD). Action irréversible.</p>
          <FormError message={error} />
        </div>
      </Dialog>
    </>
  );
}
