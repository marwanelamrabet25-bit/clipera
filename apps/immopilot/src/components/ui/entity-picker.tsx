"use client";
import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronsUpDown, Loader2, Plus, Search, X } from "lucide-react";
import { Popover } from "./overlay";
import { inputStyles } from "./field";
import { cn } from "@/lib/utils";
import { pickEntities, saveContact, type Pick } from "@/lib/actions/records";

type Kind = "contact" | "property" | "transaction" | "mandate";
const TXT: Record<Kind, [string, string]> = { contact: ["Choisir un client", "Nom, téléphone, ville…"], property: ["Choisir un bien", "Ville, adresse, référence…"], transaction: ["Choisir un dossier", "Nom du dossier…"], mandate: ["Choisir un mandat", "Rechercher…"] };

export function EntityPicker({ kind, value, onChange, id, invalid, disabled, autoOpen = false }: { kind: Kind; value: string | null; onChange: (id: string | null, label?: string) => void; id?: string; invalid?: boolean; disabled?: boolean; autoOpen?: boolean }) {
  const [open, setOpen] = useState(autoOpen); const [q, setQ] = useState(""); const [items, setItems] = useState<Pick[]>([]); const [busy, setBusy] = useState(false);
  const [known, setKnown] = useState<Pick | null>(null); const [active, setActive] = useState(0); const [err, setErr] = useState(""); const list = useId(); const seq = useRef(0);
  // Les résultats affichés correspondent-ils au texte saisi ? Sinon, Entrée attend la réponse et « Créer » reste masqué (pas de doublon ni de mauvais choix).
  const [got, setGot] = useState<string | null>(null); const ready = got === q; const enter = useRef(false); const chooseRef = useRef<(p: Pick) => void>(() => {});
  useEffect(() => { if (value && known?.id !== value) pickEntities(kind, "", value).then((r) => setKnown(r[0] ?? null)); }, [value, kind, known?.id]);
  useEffect(() => {
    if (!open) return; const n = ++seq.current;
    const t = setTimeout(() => { setBusy(true); pickEntities(kind, q).then((r) => { if (n !== seq.current) return; setItems(r); setGot(q); setActive(0); setBusy(false); setErr(""); if (enter.current && r[0]) chooseRef.current(r[0]); enter.current = false; }).catch(() => { if (n !== seq.current) return; enter.current = false; setBusy(false); setErr("La recherche n’a pas abouti. Vérifiez votre connexion."); }); }, q ? 160 : 0);
    return () => clearTimeout(t);
  }, [q, open, kind]);
  const choose = (p: Pick) => { setKnown(p); onChange(p.id, p.label); setOpen(false); setQ(""); }; useEffect(() => { chooseRef.current = choose; });
  const create = async () => {
    const w = q.trim().split(/\s+/); setBusy(true); setErr("");
    const r = await saveContact(null, { first_name: w.length > 1 ? w[0] : "", last_name: w.length > 1 ? w.slice(1).join(" ") : w[0], roles: ["prospect"] }, { force: true });
    setBusy(false); if (r.ok && r.id) choose({ id: r.id, label: q.trim() }); else if (!r.ok) setErr(r.error);
  };
  const canCreate = kind === "contact" && ready && q.trim().length > 1; const total = items.length + (canCreate ? 1 : 0);
  const shown = value ? known : null;
  return (
    <Popover open={open} onOpenChange={(o) => !disabled && setOpen(o)} className="w-[var(--radix-popover-trigger-width)] min-w-64 p-0" trigger={
      <button type="button" id={id} disabled={disabled} role="combobox" aria-expanded={open} aria-haspopup="listbox" aria-controls={list} aria-invalid={invalid || undefined} className={cn(inputStyles, "flex items-center gap-2 text-left")}>
        <span className={cn("flex-1 truncate", !value && "text-[#98a2b3]")}>{value ? (shown?.label ?? "…") : TXT[kind][0]}</span>
        {value && !disabled ? <span role="button" tabIndex={0} aria-label="Retirer" className="-mr-1 grid size-7 place-items-center text-muted hover:text-ink" onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); onChange(null); }} onKeyDown={(e) => { if (e.key === "Enter") { e.stopPropagation(); onChange(null); } }}><X className="size-3.5" /></span> : <ChevronsUpDown className="size-3.5 text-muted" aria-hidden />}
      </button>}>
      <div className="flex items-center gap-2 border-b px-3">{busy ? <Loader2 className="size-4 animate-spin text-muted" /> : <Search className="size-4 text-muted" />}
        <input autoFocus role="combobox" aria-expanded aria-controls={list} aria-label={TXT[kind][0]} value={q} onChange={(e) => { enter.current = false; setQ(e.target.value); }} placeholder={TXT[kind][1]} className="h-10 flex-1 bg-transparent text-base outline-none"
          onKeyDown={(e) => { if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, total - 1)); } if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); } if (e.key === "Enter") { e.preventDefault(); if (!ready) enter.current = true; else if (items[active]) choose(items[active]); else if (canCreate) create(); } }} /></div>
      <ul id={list} role="listbox" className="scroll-soft max-h-64 overflow-y-auto p-1">
        {items.map((p, i) => <li key={p.id} role="option" aria-selected={p.id === value} onMouseEnter={() => setActive(i)} onClick={() => choose(p)} className={cn("flex cursor-pointer items-center gap-2 rounded-[6px] px-2 py-1.5 max-md:py-2.5", i === active && "bg-sunken")}><span className="min-w-0 flex-1"><span className="block truncate">{p.label}</span>{p.sub && <span className="num block truncate text-xs text-muted">{p.sub}</span>}</span>{p.id === value && <Check className="size-4 text-brand" />}</li>)}
        {ready && !busy && !items.length && !canCreate && <li className="px-2 py-6 text-center text-sm text-muted">Aucun résultat</li>}
        {canCreate && <li role="option" aria-selected={false} onMouseEnter={() => setActive(items.length)} onClick={create} className={cn("mt-1 flex cursor-pointer items-center gap-2 rounded-[6px] border-t px-2 py-2 text-brand-ink", active === items.length && "bg-brand-wash")}><Plus className="size-4" />Créer « {q.trim()} »</li>}
        {err && <li className="px-2 py-1 text-sm text-bad">{err}</li>}
      </ul>
    </Popover>
  );
}
