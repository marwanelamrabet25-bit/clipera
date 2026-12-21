"use client";
import { useState, useTransition } from "react";
import { Plus, Trash2 } from "lucide-react";
import { deletePromotion, savePromotion, saveService, type PromotionInput, type ServiceInput } from "@/app/admin/actions/services";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, FormError, Input, Select, Toggle } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { addDaysYmd, localYmd } from "@/lib/time";
import type { Promotion, Service } from "@/lib/types";

const cents = (c: number) => (c / 100).toString().replace(".", ",");

export function ServiceForm({ service, onDone }: { service: Service | null; onDone?: () => void }) {
  const initial: ServiceInput = {
    name: service?.name ?? "",
    description: service?.description ?? "",
    duration: String(service?.duration_minutes ?? 30),
    price: service ? cents(service.price_cents) : "",
    active: service?.active ?? true,
  };
  const [v, setV] = useState<ServiceInput>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const toast = useToast();
  const set = <K extends keyof ServiceInput>(k: K, value: ServiceInput[K]) => {
    setV((s) => ({ ...s, [k]: value }));
    setErrors((e) => ({ ...e, [k]: "" }));
    setError(null);
  };
  const dirty = JSON.stringify(v) !== JSON.stringify(initial);
  return (
    <form
      className="space-y-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await saveService(service?.id ?? null, v);
          if (r.ok) {
            toast.success(r.message ?? "Enregistré");
            onDone?.();
          } else {
            setErrors(r.fieldErrors ?? {});
            setError(r.error);
          }
        });
      }}
    >
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-[2fr_1fr_1fr]">
        <Field label="Nom" htmlFor={`sv-name-${service?.id ?? "new"}`} error={errors.name} className="col-span-2 sm:col-span-1">
          <Input id={`sv-name-${service?.id ?? "new"}`} value={v.name} maxLength={80} onChange={(e) => set("name", e.target.value)} />
        </Field>
        <Field label="Durée (min)" htmlFor={`sv-dur-${service?.id ?? "new"}`} error={errors.duration}>
          <Input id={`sv-dur-${service?.id ?? "new"}`} type="number" inputMode="numeric" min={5} max={480} step={5} value={v.duration} onChange={(e) => set("duration", e.target.value)} />
        </Field>
        <Field label="Prix normal (€)" htmlFor={`sv-price-${service?.id ?? "new"}`} error={errors.price}>
          <Input id={`sv-price-${service?.id ?? "new"}`} inputMode="decimal" value={v.price} onChange={(e) => set("price", e.target.value)} />
        </Field>
      </div>
      <Field label="Description" htmlFor={`sv-desc-${service?.id ?? "new"}`} optional>
        <Input id={`sv-desc-${service?.id ?? "new"}`} value={v.description} maxLength={300} onChange={(e) => set("description", e.target.value)} />
      </Field>
      <Toggle label="Proposée aux clients" description="Désactivée, elle n'apparaît plus sur la page de réservation." checked={v.active} onChange={(e) => set("active", e.target.checked)} />
      <FormError message={error} />
      <div className="flex justify-end gap-2">
        {onDone && <Button type="button" variant="ghost" onClick={onDone}>Annuler</Button>}
        <Button type="submit" variant="primary" disabled={!dirty && Boolean(service)} loading={pending}>{service ? "Enregistrer" : "Ajouter la prestation"}</Button>
      </div>
    </form>
  );
}

export function NewServiceButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button icon={<Plus className="size-4" />} onClick={() => setOpen(true)}>Ajouter une prestation</Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Nouvelle prestation">
        {open && <ServiceForm service={null} onDone={() => setOpen(false)} />}
      </Dialog>
    </>
  );
}

export function PromotionButton({ serviceId, promotion, label }: { serviceId: string; promotion?: Promotion; label?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {promotion ? (
        <button type="button" onClick={() => setOpen(true)} className="text-[13px] text-fg-2 underline decoration-line-strong underline-offset-4 hover:text-fg">{label ?? "Modifier"}</button>
      ) : (
        <Button size="sm" icon={<Plus className="size-3.5" />} onClick={() => setOpen(true)}>{label ?? "Ajouter une offre"}</Button>
      )}
      <Dialog open={open} onClose={() => setOpen(false)} title={promotion ? "Modifier l'offre" : "Nouvelle offre"} description="Le prix de l'offre s'applique automatiquement entre ses dates, puis le prix normal reprend.">
        {open && <PromotionForm serviceId={serviceId} promotion={promotion} onDone={() => setOpen(false)} />}
      </Dialog>
    </>
  );
}

function PromotionForm({ serviceId, promotion, onDone }: { serviceId: string; promotion?: Promotion; onDone: () => void }) {
  const [v, setV] = useState<PromotionInput>({
    serviceId,
    label: promotion?.label ?? "",
    price: promotion ? cents(promotion.price_cents) : "",
    from: promotion?.starts_at ? localYmd(promotion.starts_at) : "",
    // Fin stockée à minuit du lendemain : on affiche le dernier jour inclus.
    until: promotion?.ends_at ? addDaysYmd(localYmd(promotion.ends_at), -1) : "",
    appliesOn: promotion?.applies_on ?? "appointment",
    active: promotion?.active ?? true,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const toast = useToast();
  const set = <K extends keyof PromotionInput>(k: K, value: PromotionInput[K]) => setV((s) => ({ ...s, [k]: value }));
  return (
    <form
      className="space-y-4 pt-1"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await savePromotion(promotion?.id ?? null, v);
          if (r.ok) {
            toast.success(r.message ?? "Offre enregistrée");
            onDone();
          } else {
            setErrors(r.fieldErrors ?? {});
            setError(r.error);
          }
        });
      }}
    >
      <div className="grid grid-cols-2 gap-3">
        <Field label="Nom de l'offre" htmlFor="pr-label" error={errors.label} className="col-span-2">
          <Input id="pr-label" value={v.label} maxLength={80} onChange={(e) => set("label", e.target.value)} placeholder="Ex. : Offre de lancement" />
        </Field>
        <Field label="Prix de l'offre (€)" htmlFor="pr-price" error={errors.price}>
          <Input id="pr-price" inputMode="decimal" value={v.price} onChange={(e) => set("price", e.target.value)} />
        </Field>
        <Field label="S'applique selon" htmlFor="pr-applies">
          <Select id="pr-applies" value={v.appliesOn} onChange={(e) => set("appliesOn", e.target.value as PromotionInput["appliesOn"])}>
            <option value="appointment">la date du rendez-vous</option>
            <option value="request">la date de la demande</option>
          </Select>
        </Field>
        <Field label="À partir du" htmlFor="pr-from" optional hint="Vide : dès maintenant" error={errors.from}>
          <Input id="pr-from" type="date" value={v.from} onChange={(e) => set("from", e.target.value)} />
        </Field>
        <Field label="Jusqu'au (inclus)" htmlFor="pr-until" optional hint="Vide : sans date de fin" error={errors.until}>
          <Input id="pr-until" type="date" value={v.until} min={v.from || undefined} onChange={(e) => set("until", e.target.value)} />
        </Field>
      </div>
      <Toggle label="Offre active" checked={v.active} onChange={(e) => set("active", e.target.checked)} />
      <FormError message={error} />
      <div className="flex items-center justify-between gap-2">
        {promotion ? <DeletePromotion id={promotion.id} onDone={onDone} /> : <span />}
        <div className="flex gap-2">
          <Button type="button" variant="ghost" onClick={onDone}>Annuler</Button>
          <Button type="submit" variant="primary" loading={pending}>Enregistrer</Button>
        </div>
      </div>
    </form>
  );
}

function DeletePromotion({ id, onDone }: { id: string; onDone: () => void }) {
  const [pending, start] = useTransition();
  const toast = useToast();
  return (
    <Button
      type="button"
      variant="ghost"
      loading={pending}
      icon={<Trash2 className="size-4" />}
      onClick={() => {
        if (!window.confirm("Supprimer cette offre ? Les rendez-vous déjà pris gardent leur prix.")) return;
        start(async () => {
          const r = await deletePromotion(id);
          if (r.ok) {
            toast.success(r.message ?? "Offre supprimée");
            onDone();
          } else toast.error(r.error);
        });
      }}
    >
      Supprimer
    </Button>
  );
}
