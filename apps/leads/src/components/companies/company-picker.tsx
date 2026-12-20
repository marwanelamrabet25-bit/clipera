"use client";

import { Building2, Loader2, Search, X } from "lucide-react";
import { useEffect, useState } from "react";
import { ScoreBadge } from "@/components/data/badges";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { CompanyListRow } from "@/domain/search/list-query";
import { api } from "@/lib/api-client";
import { cn } from "@/lib/utils";

export type PickedCompany = { id: string; name: string; city: string | null; prospectId: string | null };

/** Recherche d'une entreprise de la base par nom, ville ou SIRET (résultats paginés côté serveur). */
export function CompanyPicker({ value, onChange, trackedOnly, placeholder = "Rechercher une entreprise (nom, ville, SIRET)…", className }: { value: PickedCompany | null; onChange: (c: PickedCompany | null) => void; trackedOnly?: boolean; placeholder?: string; className?: string }) {
  const [q, setQ] = useState("");
  const [rows, setRows] = useState<CompanyListRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) return;
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      setLoading(true);
      const qs = new URLSearchParams({ q: term, size: "10", sort: "score" });
      if (trackedOnly) qs.set("vue", "suivis");
      api<{ rows: CompanyListRow[] }>(`/api/companies/list?${qs}`, { signal: ctrl.signal })
        .then((r) => {
          setRows(r.rows);
          setOpen(true);
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    }, 250);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q, trackedOnly]);

  if (value) {
    return (
      <div className={cn("flex h-8 items-center gap-2 rounded-md border border-line-strong bg-surface px-2.5", className)}>
        <Building2 className="size-3.5 text-subtle" />
        <span className="min-w-0 flex-1 truncate text-[13px] text-fg">
          {value.name}
          {value.city ? <span className="text-subtle"> · {value.city}</span> : null}
        </span>
        <Button size="icon-sm" variant="ghost" aria-label="Changer d'entreprise" onClick={() => onChange(null)}>
          <X />
        </Button>
      </div>
    );
  }

  return (
    <div className={cn("relative", className)}>
      <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-subtle" />
      <Input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onFocus={() => rows.length && setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        placeholder={placeholder}
        className="pl-8"
        role="combobox"
        aria-expanded={open}
        aria-controls="company-picker-list"
      />
      {loading && <Loader2 className="absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2 animate-spin text-subtle" />}
      {open && q.trim().length >= 2 && (
        <ul id="company-picker-list" role="listbox" className="absolute z-50 mt-1 max-h-72 w-full overflow-y-auto rounded-lg border border-line-strong bg-elevated p-1 shadow-xl">
          {rows.length ? (
            rows.map((r) => (
              <li key={r.id} role="option" aria-selected={false}>
                <button
                  type="button"
                  className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left hover:bg-hover"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    onChange({ id: r.id, name: r.name, city: r.city, prospectId: r.prospect_id });
                    setQ("");
                    setOpen(false);
                  }}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] text-fg">{r.name}</span>
                    <span className="block truncate text-xs text-subtle">{[r.category_label, r.postal_code, r.city].filter(Boolean).join(" · ")}</span>
                  </span>
                  <ScoreBadge score={r.score} />
                </button>
              </li>
            ))
          ) : (
            <li className="px-2 py-3 text-center text-xs text-subtle">{loading ? "Recherche…" : "Aucune entreprise trouvée dans votre base."}</li>
          )}
        </ul>
      )}
    </div>
  );
}
