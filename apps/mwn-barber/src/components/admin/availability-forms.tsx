"use client";
import { useState, useTransition } from "react";
import { CalendarX, Plus, Trash2, X } from "lucide-react";
import {
  blockHolidays, countBookingsInBlock, createBlock, deleteBlock, saveBookingRules, saveOpeningHours, type BlockInput,
} from "@/app/admin/actions/availability";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Checkbox, Field, FormError, Input, Select } from "@/components/ui/field";
import { Segmented } from "@/components/ui/segmented";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/cn";

const DAYS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];
type Range = { start: string; end: string };

// ── Horaires d'ouverture ─────────────────────────────────────────────────
export function OpeningHoursEditor({ initial }: { initial: { weekday: number; start: string; end: string }[] }) {
  const toWeek = () => DAYS.map((_, i) => initial.filter((r) => r.weekday === i + 1).sort((a, b) => a.start.localeCompare(b.start)).map((r) => ({ start: r.start, end: r.end })));
  const [week, setWeek] = useState<Range[][]>(toWeek);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const toast = useToast();
  const initialJson = JSON.stringify(toWeek());
  const dirty = JSON.stringify(week) !== initialJson;

  const update = (d: number, fn: (rs: Range[]) => Range[]) => {
    setWeek((w) => w.map((rs, i) => (i === d ? fn(rs) : rs)));
    setError(null);
  };

  return (
    <div>
      <ul className="divide-y divide-line">
        {DAYS.map((name, d) => {
          const rs = week[d]!;
          const open = rs.length > 0;
          return (
            <li key={name} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-start">
              <div className="flex w-40 shrink-0 items-center justify-between sm:h-11">
                <label className="flex cursor-pointer items-center gap-3 text-sm text-fg">
                  <input
                    type="checkbox"
                    role="switch"
                    className="peer sr-only"
                    checked={open}
                    onChange={(e) => update(d, () => (e.target.checked ? [{ start: "09:00", end: "12:00" }, { start: "14:00", end: "19:00" }] : []))}
                  />
                  <span className="relative inline-flex h-6 w-10 shrink-0 rounded-full border border-line-strong bg-raised transition-colors peer-checked:border-fg peer-checked:bg-fg peer-focus-visible:ring-2 peer-focus-visible:ring-fg-2 after:absolute after:top-1 after:left-1 after:size-4 after:rounded-full after:bg-fg-3 after:transition-transform peer-checked:after:translate-x-4 peer-checked:after:bg-canvas" aria-hidden="true" />
                  <span className="font-medium">{name}</span>
                </label>
              </div>
              <div className="min-w-0 flex-1">
                {!open ? (
                  <p className="text-sm text-fg-3 sm:leading-[44px]">Fermé</p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {rs.map((r, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <Input type="time" step={300} value={r.start} onChange={(e) => update(d, (x) => x.map((y, j) => (j === i ? { ...y, start: e.target.value } : y)))} className="w-[124px]" aria-label={`${name}, début de la plage ${i + 1}`} />
                        <span className="text-fg-3">–</span>
                        <Input type="time" step={300} value={r.end} onChange={(e) => update(d, (x) => x.map((y, j) => (j === i ? { ...y, end: e.target.value } : y)))} className="w-[124px]" aria-label={`${name}, fin de la plage ${i + 1}`} />
                        <button type="button" onClick={() => update(d, (x) => x.filter((_, j) => j !== i))} className="inline-flex size-9 items-center justify-center rounded-sm text-fg-3 hover:bg-raised hover:text-fg" aria-label={`Supprimer la plage ${i + 1} du ${name.toLowerCase()}`}>
                          <X className="size-4" />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => update(d, (x) => [...x, { start: x.at(-1)?.end ?? "14:00", end: "19:00" }])}
                      className="inline-flex h-8 w-fit items-center gap-1.5 rounded-sm px-2 text-[13px] text-fg-3 hover:bg-raised hover:text-fg"
                    >
                      <Plus className="size-3.5" aria-hidden="true" /> Ajouter une plage
                    </button>
                  </div>
                )}
              </div>
              {d === 0 && open && (
                <button type="button" className="text-[13px] text-fg-3 underline-offset-4 hover:text-fg hover:underline sm:h-11" onClick={() => setWeek((w) => w.map((x, i) => (i === 0 ? x : x.length ? week[0]!.map((r) => ({ ...r })) : x)))}>
                  Copier sur les jours ouverts
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-[13px] text-fg-3">Une pause se règle avec deux plages (ex. 9h–12h30 puis 14h–19h). Les horaires suivent l&apos;heure de Paris, changements d&apos;heure compris.</p>
      <FormError message={error} />
      <div className="mt-4 flex justify-end gap-2">
        {dirty && <Button variant="ghost" onClick={() => setWeek(toWeek())}>Annuler</Button>}
        <Button
          variant="primary"
          disabled={!dirty}
          loading={pending}
          onClick={() =>
            start(async () => {
              const ranges = week.flatMap((rs, i) => rs.map((r) => ({ weekday: i + 1, ...r })));
              const r = await saveOpeningHours(ranges);
              if (r.ok) toast.success(r.message ?? "Horaires enregistrés");
              else setError(r.error);
            })
          }
        >
          Enregistrer les horaires
        </Button>
      </div>
    </div>
  );
}

// ── Règles de réservation ────────────────────────────────────────────────
export function BookingRulesForm({ initial }: { initial: { slot_interval_minutes: number; buffer_minutes: number; min_notice_minutes: number; max_advance_days: number } }) {
  const [v, setV] = useState({
    slot_interval_minutes: String(initial.slot_interval_minutes),
    buffer_minutes: String(initial.buffer_minutes),
    min_notice_hours: String(initial.min_notice_minutes / 60),
    max_advance_days: String(initial.max_advance_days),
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  const toast = useToast();
  const set = (k: keyof typeof v, value: string) => setV((s) => ({ ...s, [k]: value }));
  return (
    <form
      className="space-y-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await saveBookingRules({
            slot_interval_minutes: v.slot_interval_minutes,
            buffer_minutes: v.buffer_minutes,
            min_notice_minutes: Math.round(Number(v.min_notice_hours.replace(",", ".")) * 60),
            max_advance_days: v.max_advance_days,
          });
          if (r.ok) toast.success(r.message ?? "Enregistré");
          else {
            setErrors(r.fieldErrors ?? {});
            toast.error(r.error);
          }
        });
      }}
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Field label="Créneaux toutes les" htmlFor="r-interval" error={errors.slot_interval_minutes}>
          <Select id="r-interval" value={v.slot_interval_minutes} onChange={(e) => set("slot_interval_minutes", e.target.value)}>
            {[5, 10, 15, 20, 30, 60].map((n) => <option key={n} value={n}>{n} min</option>)}
          </Select>
        </Field>
        <Field label="Battement entre clients" htmlFor="r-buffer" hint="minutes" error={errors.buffer_minutes}>
          <Input id="r-buffer" type="number" inputMode="numeric" min={0} max={120} value={v.buffer_minutes} onChange={(e) => set("buffer_minutes", e.target.value)} />
        </Field>
        <Field label="Délai minimum" htmlFor="r-notice" hint="heures avant le rendez-vous" error={errors.min_notice_minutes}>
          <Input id="r-notice" inputMode="decimal" value={v.min_notice_hours} onChange={(e) => set("min_notice_hours", e.target.value)} />
        </Field>
        <Field label="Réservable jusqu'à" htmlFor="r-advance" hint="jours à l'avance" error={errors.max_advance_days}>
          <Input id="r-advance" type="number" inputMode="numeric" min={1} max={365} value={v.max_advance_days} onChange={(e) => set("max_advance_days", e.target.value)} />
        </Field>
      </div>
      <div className="flex justify-end">
        <Button type="submit" variant="primary" loading={pending}>Enregistrer les règles</Button>
      </div>
    </form>
  );
}

// ── Périodes bloquées ────────────────────────────────────────────────────
export function BlockPeriodButton({ defaultDate, label = "Bloquer une période", variant = "primary" }: { defaultDate: string; label?: string; variant?: "primary" | "secondary" }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant={variant} icon={<CalendarX className="size-4" />} onClick={() => setOpen(true)}>{label}</Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Bloquer une période" description="Aucun créneau n'y sera proposé. Les rendez-vous existants ne sont pas modifiés.">
        {open && <BlockForm defaultDate={defaultDate} onDone={() => setOpen(false)} />}
      </Dialog>
    </>
  );
}

export function BlockForm({ defaultDate, defaultTime, onDone }: { defaultDate: string; defaultTime?: string; onDone: () => void }) {
  const [v, setV] = useState<BlockInput>({
    kind: "block",
    allDay: !defaultTime,
    fromDate: defaultDate,
    toDate: defaultDate,
    fromTime: defaultTime ?? "12:00",
    toTime: defaultTime ? `${String(Math.min(23, Number(defaultTime.slice(0, 2)) + 1)).padStart(2, "0")}:${defaultTime.slice(3)}` : "14:00",
    label: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [warning, setWarning] = useState<number | null>(null);
  const [pending, start] = useTransition();
  const toast = useToast();
  const set = <K extends keyof BlockInput>(k: K, value: BlockInput[K]) => {
    setV((s) => ({ ...s, [k]: value, ...(k === "fromDate" && s.toDate! < (value as string) ? { toDate: value as string } : {}) }));
    setWarning(null);
  };
  const submit = (confirmed: boolean) =>
    start(async () => {
      if (!confirmed) {
        const n = await countBookingsInBlock(v);
        if (n > 0) {
          setWarning(n);
          return;
        }
      }
      const r = await createBlock(v);
      if (r.ok) {
        toast.success(r.message ?? "Période bloquée");
        onDone();
      } else setErrors(r.fieldErrors ?? { _: r.error });
    });

  return (
    <form className="space-y-4 pt-1" noValidate onSubmit={(e) => { e.preventDefault(); submit(false); }}>
      <Segmented
        items={[{ key: "block", label: "Indisponible" }, { key: "closure", label: "Fermeture" }, { key: "vacation", label: "Congés" }]}
        active={v.kind}
        onSelect={(k) => set("kind", k as BlockInput["kind"])}
      />
      <Checkbox label="Journées entières" checked={v.allDay} onChange={(e) => set("allDay", e.target.checked)} />
      <div className="grid grid-cols-2 gap-3">
        <Field label="Du" htmlFor="bl-from" error={errors.fromDate}>
          <Input id="bl-from" type="date" value={v.fromDate} onChange={(e) => set("fromDate", e.target.value)} />
        </Field>
        <Field label="Au" htmlFor="bl-to" error={errors.toDate}>
          <Input id="bl-to" type="date" value={v.toDate} min={v.fromDate} onChange={(e) => set("toDate", e.target.value)} />
        </Field>
        {!v.allDay && (
          <>
            <Field label="De" htmlFor="bl-from-t" error={errors.fromTime}>
              <Input id="bl-from-t" type="time" step={300} value={v.fromTime} onChange={(e) => set("fromTime", e.target.value)} />
            </Field>
            <Field label="À" htmlFor="bl-to-t" error={errors.toTime}>
              <Input id="bl-to-t" type="time" step={300} value={v.toTime} onChange={(e) => set("toTime", e.target.value)} />
            </Field>
          </>
        )}
      </div>
      <Field label="Libellé" htmlFor="bl-label" optional hint="Visible uniquement par toi.">
        <Input id="bl-label" value={v.label} maxLength={200} onChange={(e) => set("label", e.target.value)} placeholder="Ex. : rendez-vous médical" />
      </Field>
      <FormError message={errors._} />
      {warning !== null && (
        <div className="rounded-sm border border-red-line bg-red-wash p-3 text-[13px] text-fg">
          {warning} rendez-vous {warning > 1 ? "tombent" : "tombe"} dans cette période. Ils ne seront ni annulés ni modifiés : pense à les déplacer ou à prévenir les clients.
          <div className="mt-2"><Button size="sm" loading={pending} onClick={() => submit(true)}>Bloquer quand même</Button></div>
        </div>
      )}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onDone}>Annuler</Button>
        <Button type="submit" variant="primary" loading={pending}>Bloquer</Button>
      </div>
    </form>
  );
}

export function DeleteBlockButton({ id }: { id: string }) {
  const [pending, start] = useTransition();
  const toast = useToast();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (!window.confirm("Débloquer cette période ? Les créneaux redeviendront réservables.")) return;
        start(async () => {
          const r = await deleteBlock(id);
          if (r.ok) toast.success(r.message ?? "Période débloquée");
          else toast.error(r.error);
        });
      }}
      className={cn("inline-flex size-9 shrink-0 items-center justify-center rounded-sm text-fg-3 hover:bg-raised hover:text-red", pending && "opacity-50")}
      aria-label="Débloquer cette période"
    >
      <Trash2 className="size-4" />
    </button>
  );
}

export function HolidaysButton({ year }: { year: number }) {
  const [pending, start] = useTransition();
  const toast = useToast();
  return (
    <Button
      variant="secondary"
      loading={pending}
      onClick={() =>
        start(async () => {
          const r = await blockHolidays(year);
          if (r.ok) toast.success(r.message ?? "Jours fériés bloqués");
          else toast.error(r.error);
        })
      }
    >
      Bloquer les jours fériés {year}
    </Button>
  );
}
