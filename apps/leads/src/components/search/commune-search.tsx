"use client";

import { Loader2, MapPin } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api-client";

export type CommuneHit = { code: string; name: string; postalCodes: string[]; departmentCode?: string; population?: number; lat?: number; lon?: number };
export type AddressHit = { label: string; lat: number; lon: number; postcode?: string; citycode?: string; city?: string };

/** Autocomplétion (communes via l'API Géo, adresses via le géocodeur IGN), appels côté serveur. */
export function PlaceSearch<T extends CommuneHit | AddressHit>({
  kind,
  placeholder,
  onPick,
}: {
  kind: "commune" | "address";
  placeholder: string;
  onPick: (hit: T) => void;
}) {
  const [q, setQ] = useState("");
  const [rawHits, setHits] = useState<T[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState(0);
  const ctrl = useRef<AbortController | null>(null);
  const minLength = kind === "address" ? 4 : 2;
  // Terme trop court : aucune suggestion affichée (dérivé, sans remise à zéro dans un effet).
  const hits = q.trim().length < minLength ? [] : rawHits;

  useEffect(() => {
    const term = q.trim();
    if (term.length < minLength) return;
    const t = setTimeout(async () => {
      ctrl.current?.abort();
      ctrl.current = new AbortController();
      setLoading(true);
      setError(null);
      try {
        const r = await api<{ items: T[] }>(`/api/geo/${kind === "commune" ? "communes" : "address"}?q=${encodeURIComponent(term)}`, { signal: ctrl.current.signal });
        setHits(r.items);
        setActive(0);
        setOpen(true);
      } catch (e) {
        if ((e as Error).name !== "AbortError") {
          setError((e as Error).message);
          setHits([]);
        }
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => clearTimeout(t);
  }, [q, kind, minLength]);

  const pick = (h: T) => {
    onPick(h);
    setQ("");
    setHits([]);
    setOpen(false);
  };

  return (
    <div className="relative">
      <div className="relative">
        <MapPin className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-subtle" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onFocus={() => hits.length && setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={(e) => {
            if (!open || !hits.length) return;
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((a) => Math.min(hits.length - 1, a + 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((a) => Math.max(0, a - 1));
            } else if (e.key === "Enter") {
              e.preventDefault();
              pick(hits[active]!);
            }
          }}
          placeholder={placeholder}
          className="pl-8"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
        />
        {loading && <Loader2 className="absolute right-2.5 top-1/2 size-4 -translate-y-1/2 animate-spin text-subtle" />}
      </div>
      {error && <p className="mt-1 text-xs text-danger-soft">{error}</p>}
      {open && hits.length > 0 && (
        <ul className="absolute z-50 mt-1 max-h-64 w-full overflow-y-auto rounded-lg border border-line-strong bg-elevated p-1 shadow-pop" role="listbox">
          {hits.map((h, i) => {
            const isCommune = "code" in h;
            return (
              <li key={isCommune ? (h as CommuneHit).code : `${(h as AddressHit).label}-${i}`} role="option" aria-selected={i === active}>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => pick(h)}
                  className={`flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-[13px] ${i === active ? "bg-hover" : ""}`}
                >
                  <span className="truncate">{isCommune ? (h as CommuneHit).name : (h as AddressHit).label}</span>
                  <span className="shrink-0 text-xs text-subtle">
                    {isCommune ? `${(h as CommuneHit).postalCodes[0] ?? ""}${(h as CommuneHit).postalCodes.length > 1 ? "…" : ""} · ${(h as CommuneHit).departmentCode ?? ""}` : (h as AddressHit).postcode}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {open && !loading && q.trim().length >= minLength && hits.length === 0 && !error && <p className="mt-1 text-xs text-subtle">Aucun résultat.</p>}
    </div>
  );
}
