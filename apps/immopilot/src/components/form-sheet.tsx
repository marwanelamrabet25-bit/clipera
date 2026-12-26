"use client";
import { useEffect, useMemo, useState } from "react";
import { useForm, Controller, type FieldValues, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ChevronDown, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import type { z } from "zod";
import { Sheet, useConfirm } from "./ui/overlay";
import { Button } from "./ui/button";
import { Chips, Field, Input, Select, Switch, Tags, Textarea } from "./ui/field";
import { EntityPicker } from "./ui/entity-picker";
import { phoneFr } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Option } from "@/lib/constants";
import type { Result } from "@/lib/action";

type V = Record<string, unknown>;
export type FieldDef = {
  name: string; label: string; type?: "text" | "email" | "tel" | "textarea" | "number" | "money" | "date" | "time" | "select" | "chips" | "multi" | "tags" | "contact" | "property" | "transaction" | "mandate" | "switch";
  options?: Option[]; span?: 2 | 3 | 4 | 6; placeholder?: string; hint?: string; more?: boolean; show?: (v: V) => boolean; suffix?: string; suggestions?: string[]; rows?: number; disabled?: boolean; autoFocus?: boolean; onSet?: (value: unknown, set: (n: string, v: unknown) => void, all: V) => void;
};
export type FormProps = { schema: z.ZodType; fields: FieldDef[]; defaults: V; submit: (raw: V, o?: { force?: boolean }) => Promise<Result>; submitLabel?: string; success: string; onDone?: (r: { id?: string }, raw: V) => void };

const SPAN = { 2: "sm:col-span-2", 3: "sm:col-span-3", 4: "sm:col-span-4", 6: "sm:col-span-6" };

export function useEntityForm({ schema, fields, defaults, submit, success, onDone }: FormProps) {
  const form = useForm<FieldValues>({ resolver: zodResolver(schema as never) as unknown as Resolver<FieldValues>, defaultValues: Object.fromEntries(Object.entries(defaults).map(([k, v]) => [k, typeof v === "string" && v && fields.some((f) => f.name === k && f.type === "tel") ? phoneFr(v) : v])), shouldFocusError: true });
  const [warn, setWarn] = useState<{ text: string; confirm?: string } | null>(null); const [busy, setBusy] = useState(false);
  const run = async (force?: boolean) => {
    setBusy(true); const raw = form.getValues();
    try {
      const r = await submit(raw, { force });
      if (r.ok) { toast.success(r.message ?? success); setWarn(null); onDone?.({ id: r.id }, raw); }
      else { for (const [k, m] of Object.entries(r.fields ?? {})) form.setError(fields.some((f) => f.name === k) ? k : "root", { message: m }); setWarn({ text: r.error, confirm: r.confirm }); }
    } catch { setWarn({ text: "Connexion interrompue : rien n’a été enregistré. Vos saisies sont conservées, réessayez." }); }
    setBusy(false);
  };
  return { form, warn, busy, run, onSubmit: form.handleSubmit(() => run(), () => setWarn(null)) };
}

export function FormFields({ form, fields }: { form: ReturnType<typeof useEntityForm>["form"]; fields: FieldDef[] }) {
  const v = form.watch(); const errors = form.formState.errors;
  const hasMore = fields.some((f) => f.more); const openInit = fields.some((f) => f.more && errors[f.name]);
  const [more, setMore] = useState(false); const showMore = more || openInit;
  const set = (n: string, val: unknown) => form.setValue(n, val, { shouldDirty: true, shouldValidate: form.formState.isSubmitted });
  const render = (f: FieldDef) => {
    if (f.show && !f.show(v)) return null;
    const err = errors[f.name]?.message as string | undefined; const id = `f-${f.name}`; const t = f.type ?? "text";
    const change = (val: unknown) => { set(f.name, val); f.onSet?.(val, set, v); };
    if (t === "switch") return <div key={f.name} className="col-span-full flex items-center justify-between gap-4 rounded-md border bg-canvas px-3 py-2.5"><div><p className="text-sm font-medium">{f.label}</p>{f.hint && <p className="text-sm text-muted">{f.hint}</p>}</div><Switch label={f.label} checked={!!v[f.name]} onChange={change} /></div>;
    return (
      <Field key={f.name} label={f.label} htmlFor={id} error={err} hint={f.hint} className={cn((f.span ?? 6) <= 3 && ["date", "time", "number", "money", "select"].includes(t) ? "col-span-1" : "col-span-full", SPAN[f.span ?? 6])}>
        <Controller control={form.control} name={f.name} render={({ field: c }) => {
          const base = { id, name: c.name, ref: c.ref, onBlur: c.onBlur, "aria-invalid": err ? true : undefined, disabled: f.disabled, placeholder: f.placeholder, autoFocus: f.autoFocus };
          const s = (c.value ?? "") as string;
          if (t === "textarea") return <Textarea {...base} rows={f.rows ?? 3} value={s} onChange={(e) => change(e.target.value)} />;
          if (t === "select") return <Select {...base} value={s} options={f.options ?? []} placeholder={f.placeholder} onChange={(e) => change(e.target.value)} />;
          if (t === "chips" || t === "multi") return <Chips required label={f.label} multiple={t === "multi"} options={f.options ?? []} value={c.value as string[]} onChange={change} />;
          if (t === "tags") return <Tags id={id} value={(c.value as string[]) ?? []} onChange={change} placeholder={f.placeholder} suggestions={f.suggestions} />;
          if (t === "contact" || t === "property" || t === "transaction" || t === "mandate") return <EntityPicker id={id} kind={t} value={(c.value as string) || null} onChange={change} invalid={!!err} disabled={f.disabled} />;
          if (t === "money" || t === "number") return <span className="relative block"><Input {...base} inputMode="decimal" autoComplete="off" value={c.value == null ? "" : typeof c.value === "number" ? (t === "money" ? c.value.toLocaleString("fr-FR") : String(c.value).replace(".", ",")) : String(c.value)} className="num pr-9" onChange={(e) => change(e.target.value)} onBlur={() => { const n = s && Number(String(s).replace(/[\s\u202f\u00a0]/g, "").replace(",", ".")); if (typeof n === "number" && !Number.isNaN(n)) set(f.name, t === "money" ? n.toLocaleString("fr-FR", { maximumFractionDigits: 0 }) : String(n).replace(".", ",")); c.onBlur(); }} /><span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted">{f.suffix ?? (t === "money" ? "€" : "")}</span></span>;
          return <Input {...base} type={t} autoComplete="off" value={s} onChange={(e) => change(e.target.value)} />;
        }} />
      </Field>
    );
  };
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-6">
      {fields.filter((f) => !f.more).map(render)}
      {hasMore && <button type="button" onClick={() => setMore((m) => !m)} aria-expanded={showMore} className="col-span-full flex items-center gap-1.5 border-t pt-3 text-sm font-medium text-brand-ink max-md:h-11"><ChevronDown className={cn("size-4 transition-transform", showMore && "rotate-180")} />{showMore ? "Moins de détails" : "Plus de détails"}</button>}
      {showMore && fields.filter((f) => f.more).map(render)}
    </div>
  );
}

export function FormWarning({ warn, onForce, busy, root }: { warn: { text: string; confirm?: string } | null; onForce: () => void; busy: boolean; root?: string }) {
  if (!warn && !root) return null;
  return <div role="alert" className={cn("mt-4 flex gap-2.5 rounded-md border px-3 py-2.5 text-sm", warn?.confirm ? "border-warn-line bg-warn-wash text-warn" : "border-bad-line bg-bad-wash text-bad")}><TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden /><div className="flex-1"><p>{warn?.text ?? root}</p>{warn?.confirm && <Button size="sm" className="mt-2" loading={busy} onClick={onForce}>{warn.confirm}</Button>}</div></div>;
}

export function FormSheet({ open, onClose, title, description, submitLabel = "Enregistrer", ...p }: FormProps & { open: boolean; onClose: () => void; title: string; description?: string }) {
  const { form, warn, busy, run, onSubmit } = useEntityForm(p); const confirm = useConfirm(); const dirty = form.formState.isDirty;
  const close = async () => { if (busy) return; if (!dirty || (await confirm({ title: "Abandonner la saisie ?", body: "Ce que vous avez saisi ne sera pas enregistré.", confirm: "Abandonner", danger: true }))) onClose(); };
  useEffect(() => { const h = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key === "Enter") { e.preventDefault(); onSubmit(); } }; window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h); }, [onSubmit]);
  const formId = useMemo(() => `form-${title.replace(/\W+/g, "-")}`, [title]);
  return (
    <Sheet open={open} onOpenChange={(o) => !o && close()} title={title} description={description} footer={<><Button onClick={close}>Annuler</Button><Button variant="primary" type="submit" form={formId} loading={busy}>{submitLabel}</Button></>}>
      <form id={formId} method="post" onSubmit={onSubmit} noValidate><FormFields form={form} fields={p.fields} /><FormWarning warn={warn} busy={busy} onForce={() => run(true)} root={form.formState.errors.root?.message} /></form>
    </Sheet>
  );
}
