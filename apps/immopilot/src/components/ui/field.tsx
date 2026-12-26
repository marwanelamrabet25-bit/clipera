"use client";
import { useId, useState } from "react";
import { Check, ChevronDown, Plus, X } from "lucide-react";
import { Checkbox as C, Switch as S } from "radix-ui";
import { cn } from "@/lib/utils";
import type { Option } from "@/lib/constants";

export const inputStyles = "h-9 w-full min-w-0 rounded-md border border-line-2 bg-surface px-3 text-base text-ink shadow-xs outline-none transition-[border-color,box-shadow] duration-150 hover:border-[#c3c9d3] focus:border-brand focus:ring-3 focus:ring-brand/15 disabled:bg-sunken disabled:text-muted aria-invalid:border-bad aria-invalid:ring-bad/10 max-md:h-11";

export function Field({ label, error, hint, children, className, htmlFor, optional }: { label?: string; error?: string; hint?: React.ReactNode; children: React.ReactNode; className?: string; htmlFor?: string; optional?: boolean }) {
  return (
    <div className={cn("min-w-0", className)}>
      {label && <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium text-ink">{label}{optional && <span className="font-normal text-muted"> (facultatif)</span>}</label>}
      {children}
      {error ? <p role="alert" className="mt-1.5 text-sm text-bad">{error}</p> : hint && <p className="mt-1.5 text-sm text-muted">{hint}</p>}
    </div>
  );
}
export const Input = ({ className, ...p }: React.ComponentProps<"input">) => <input className={cn(inputStyles, className)} {...p} />;
export const Textarea = ({ className, ...p }: React.ComponentProps<"textarea">) => <textarea rows={3} className={cn(inputStyles, "h-auto min-h-20 resize-y py-2 leading-relaxed max-md:h-auto", className)} {...p} />;
export function Select({ options, className, placeholder, ...p }: React.ComponentProps<"select"> & { options: Option[]; placeholder?: string }) {
  return (
    <span className={cn("relative block min-w-0", className && /(^|\s)w-/.test(className) && "shrink-0", className)}>
      <select className={cn(inputStyles, "appearance-none truncate pr-8")} {...p}>{placeholder != null && <option value="">{placeholder}</option>}{options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
    </span>
  );
}
export function Checkbox({ checked, onChange, label, className }: { checked: boolean | "indeterminate"; onChange: (v: boolean) => void; label: string; className?: string }) {
  return <C.Root aria-label={label} checked={checked} onCheckedChange={(v) => onChange(v === true)} onClick={(e) => e.stopPropagation()} className={cn("relative grid size-[18px] shrink-0 place-items-center rounded-[5px] border border-line-2 bg-surface shadow-xs transition-colors before:absolute before:-inset-2.5 hover:border-brand data-[state=checked]:border-brand data-[state=indeterminate]:border-brand data-[state=checked]:bg-brand data-[state=indeterminate]:bg-brand", className)}><C.Indicator className="text-white">{checked === "indeterminate" ? <span className="block h-0.5 w-2 rounded bg-white" /> : <Check className="size-3.5" strokeWidth={3} />}</C.Indicator></C.Root>;
}
export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return <S.Root aria-label={label} checked={checked} disabled={disabled} onCheckedChange={onChange} className="relative h-5 w-9 shrink-0 rounded-full bg-line-2 transition-colors before:absolute before:-inset-3 data-[state=checked]:bg-brand disabled:opacity-50"><S.Thumb className="block size-4 translate-x-0.5 rounded-full bg-white shadow transition-transform data-[state=checked]:translate-x-[18px]" /></S.Root>;
}
/** Choix visibles d'un coup d'œil, unique ou multiple. */
export function Chips({ options, value, onChange, multiple, label, required }: { options: Option[]; value: string | string[] | null | undefined; onChange: (v: string | string[]) => void; multiple?: boolean; label?: string; required?: boolean }) {
  const sel = Array.isArray(value) ? value : value ? [value] : [];
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((o) => { const on = sel.includes(o.value); return (
        <button key={o.value} type="button" aria-pressed={on} onClick={() => onChange(multiple ? (on ? sel.filter((x) => x !== o.value) : [...sel, o.value]) : on && !required ? "" : o.value)}
          className={cn("h-8 rounded-md border px-2.5 text-sm transition-colors max-md:h-10 max-md:px-3", on ? "border-brand bg-brand-wash font-medium text-brand-ink" : "border-line-2 bg-surface text-ink-2 hover:border-[#c3c9d3] hover:bg-canvas")}>{o.label}</button>); })}
    </div>
  );
}
/** Mots libres, avec suggestions. */
export function Tags({ value, onChange, placeholder, suggestions = [], id }: { value: string[]; onChange: (v: string[]) => void; placeholder?: string; suggestions?: string[]; id?: string }) {
  const [txt, setTxt] = useState(""); const list = useId();
  const add = (s: string) => { const t = s.split(",").map((x) => x.trim()).filter((x) => x && !value.includes(x)); if (t.length) onChange([...value, ...t]); setTxt(""); };
  return (
    <div className="flex flex-wrap items-center gap-1.5 rounded-md border border-line-2 bg-surface p-1.5 shadow-xs focus-within:border-brand focus-within:ring-3 focus-within:ring-brand/15">
      {value.map((t) => <span key={t} className="inline-flex h-7 items-center gap-1 rounded bg-sunken pl-2 text-sm">{t}<button type="button" aria-label={`Retirer ${t}`} className="grid size-7 place-items-center text-muted hover:text-ink" onClick={() => onChange(value.filter((x) => x !== t))}><X className="size-3" /></button></span>)}
      <input id={id} list={list} value={txt} placeholder={value.length ? "" : placeholder} onChange={(e) => (e.target.value.endsWith(",") ? add(e.target.value) : setTxt(e.target.value))}
        onKeyDown={(e) => { if (e.key === "Enter" && txt.trim()) { e.preventDefault(); add(txt); } if (e.key === "Backspace" && !txt && value.length) onChange(value.slice(0, -1)); }} onBlur={() => txt.trim() && add(txt)}
        className="h-7 min-w-28 flex-1 bg-transparent px-1.5 text-base outline-none" />
      {txt.trim() && <button type="button" onMouseDown={(e) => { e.preventDefault(); add(txt); }} className="grid size-7 place-items-center rounded text-brand-ink hover:bg-brand-wash" aria-label="Ajouter"><Plus className="size-4" /></button>}
      <datalist id={list}>{suggestions.filter((s) => !value.includes(s)).map((s) => <option key={s} value={s} />)}</datalist>
    </div>
  );
}
