"use client";

import dynamic from "next/dynamic";
import { Building2, Globe2, Hash, Landmark, LocateFixed, Map as MapIcon, Navigation, PenTool, X } from "lucide-react";
import { useMemo, useState } from "react";
import { Input, Label } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/misc";
import { Checkbox, Popover, PopoverContent, PopoverTrigger } from "@/components/ui/overlays";
import { DEPARTMENTS, REGIONS } from "@/domain/geo/france";
import type { SearchArea } from "@/domain/search/params";
import { cn } from "@/lib/utils";
import { PlaceSearch, type AddressHit, type CommuneHit } from "./commune-search";

const ZoneDrawMap = dynamic(() => import("@/components/map/zone-draw-map").then((m) => m.ZoneDrawMap), { ssr: false, loading: () => <Skeleton className="h-72 w-full" /> });

const MODES: { id: SearchArea["mode"]; label: string; icon: React.ReactNode }[] = [
  { id: "city", label: "Ville", icon: <Building2 /> },
  { id: "postal_code", label: "Code postal", icon: <Hash /> },
  { id: "department", label: "Département", icon: <Landmark /> },
  { id: "region", label: "Région", icon: <MapIcon /> },
  { id: "radius", label: "Rayon", icon: <LocateFixed /> },
  { id: "address", label: "Adresse", icon: <Navigation /> },
  { id: "polygon", label: "Zone dessinée", icon: <PenTool /> },
  { id: "france", label: "France entière", icon: <Globe2 /> },
];

export function emptyArea(mode: SearchArea["mode"]): SearchArea {
  switch (mode) {
    case "city":
      return { mode, communes: [] };
    case "postal_code":
      return { mode, postalCodes: [], communes: [] };
    case "department":
      return { mode, departments: [] };
    case "region":
      return { mode, regions: [] };
    case "radius":
      return { mode, center: { lat: 0, lon: 0, label: "" }, radiusKm: 10 };
    case "address":
      return { mode, address: { lat: 0, lon: 0, label: "" }, radiusKm: 2 };
    case "polygon":
      return { mode, polygon: [], label: "Zone dessinée" };
    case "france":
      return { mode, includeOverseas: false };
  }
}

const toRef = (c: CommuneHit) => ({ code: c.code, name: c.name, postalCodes: c.postalCodes.slice(0, 60), lat: c.lat, lon: c.lon, departmentCode: c.departmentCode });

function Chip({ children, onRemove }: { children: React.ReactNode; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-line-strong bg-elevated py-0.5 pl-2 pr-1 text-xs">
      {children}
      <button type="button" onClick={onRemove} className="rounded p-0.5 text-subtle hover:bg-hover hover:text-fg" aria-label="Retirer">
        <X className="size-3" />
      </button>
    </span>
  );
}

function RadiusSlider({ value, max, onChange }: { value: number; max: number; onChange: (v: number) => void }) {
  return (
    <div className="grid gap-1.5">
      <div className="flex items-center justify-between">
        <Label>Rayon</Label>
        <span className="tabular text-xs text-fg">{value} km</span>
      </div>
      <input type="range" min={max <= 50 ? 0.5 : 1} max={max} step={max <= 50 ? 0.5 : 1} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-[#3b82f6]" aria-label="Rayon en kilomètres" />
    </div>
  );
}

export function ZonePicker({ value, onChange }: { value: SearchArea; onChange: (a: SearchArea) => void }) {
  const [postal, setPostal] = useState("");
  const [deptQuery, setDeptQuery] = useState("");
  const depts = useMemo(() => {
    const q = deptQuery.trim().toLowerCase();
    return DEPARTMENTS.filter((d) => !q || d.code.toLowerCase().startsWith(q) || d.name.toLowerCase().includes(q));
  }, [deptQuery]);

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-1">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => value.mode !== m.id && onChange(emptyArea(m.id))}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs transition-colors [&_svg]:size-3.5",
              value.mode === m.id ? "border-primary-line bg-primary-wash text-primary-soft" : "border-line text-muted hover:border-line-strong hover:text-fg",
            )}
            aria-pressed={value.mode === m.id}
          >
            {m.icon}
            {m.label}
          </button>
        ))}
      </div>

      {value.mode === "city" && (
        <div className="grid gap-2">
          <PlaceSearch<CommuneHit>
            kind="commune"
            placeholder="Rechercher une commune (ex. Lyon, Bordeaux…)"
            onPick={(c) => !value.communes.some((x) => x.code === c.code) && value.communes.length < 20 && onChange({ ...value, communes: [...value.communes, toRef(c)] })}
          />
          <div className="flex flex-wrap gap-1.5">
            {value.communes.map((c) => (
              <Chip key={c.code} onRemove={() => onChange({ ...value, communes: value.communes.filter((x) => x.code !== c.code) })}>
                {c.name} <span className="text-subtle">{c.departmentCode}</span>
              </Chip>
            ))}
          </div>
          <p className="text-xs text-subtle">Jusqu&apos;à 20 communes. Paris, Lyon et Marseille incluent automatiquement leurs arrondissements.</p>
        </div>
      )}

      {value.mode === "postal_code" && (
        <div className="grid gap-2">
          <Input
            value={postal}
            inputMode="numeric"
            maxLength={5}
            placeholder="Code postal puis Entrée (ex. 69002)"
            onChange={(e) => setPostal(e.target.value.replace(/\D/g, ""))}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                if (/^\d{5}$/.test(postal) && !value.postalCodes.includes(postal) && value.postalCodes.length < 20) onChange({ ...value, postalCodes: [...value.postalCodes, postal], communes: [] });
                setPostal("");
              }
            }}
          />
          <div className="flex flex-wrap gap-1.5">
            {value.postalCodes.map((c) => (
              <Chip key={c} onRemove={() => onChange({ ...value, postalCodes: value.postalCodes.filter((x) => x !== c), communes: [] })}>
                {c}
              </Chip>
            ))}
          </div>
        </div>
      )}

      {value.mode === "department" && (
        <div className="grid gap-2">
          <Popover>
            <PopoverTrigger asChild>
              <button type="button" className="flex h-8 items-center justify-between rounded-md border border-line-strong bg-surface px-2.5 text-left text-[13px] text-muted hover:text-fg">
                {value.departments.length ? `${value.departments.length} département(s) sélectionné(s)` : "Choisir des départements…"}
              </button>
            </PopoverTrigger>
            <PopoverContent className="w-80 p-2">
              <Input value={deptQuery} onChange={(e) => setDeptQuery(e.target.value)} placeholder="Numéro ou nom…" autoFocus />
              <ul className="mt-2 max-h-64 overflow-y-auto">
                {depts.map((d) => {
                  const on = value.departments.includes(d.code);
                  return (
                    <li key={d.code}>
                      <label className="flex cursor-pointer items-center gap-2 rounded px-1.5 py-1 text-[13px] hover:bg-hover">
                        <Checkbox
                          checked={on}
                          disabled={!on && value.departments.length >= 15}
                          onCheckedChange={() => onChange({ ...value, departments: on ? value.departments.filter((x) => x !== d.code) : [...value.departments, d.code] })}
                        />
                        <span className="tabular w-8 text-subtle">{d.code}</span>
                        {d.name}
                      </label>
                    </li>
                  );
                })}
              </ul>
            </PopoverContent>
          </Popover>
          <div className="flex flex-wrap gap-1.5">
            {value.departments.map((c) => (
              <Chip key={c} onRemove={() => onChange({ ...value, departments: value.departments.filter((x) => x !== c) })}>
                {DEPARTMENTS.find((d) => d.code === c)?.name} ({c})
              </Chip>
            ))}
          </div>
          <p className="text-xs text-subtle">15 départements maximum par recherche. La recherche est découpée par département.</p>
        </div>
      )}

      {value.mode === "region" && (
        <div className="flex flex-wrap gap-1.5">
          {REGIONS.map((r) => {
            const on = value.regions.includes(r.code);
            return (
              <button
                key={r.code}
                type="button"
                disabled={!on && value.regions.length >= 4}
                onClick={() => onChange({ ...value, regions: on ? value.regions.filter((x) => x !== r.code) : [...value.regions, r.code] })}
                className={cn("rounded-md border px-2 py-1 text-xs disabled:opacity-40", on ? "border-primary-line bg-primary-wash text-primary-soft" : "border-line text-muted hover:text-fg")}
                aria-pressed={on}
              >
                {r.name}
              </button>
            );
          })}
        </div>
      )}

      {value.mode === "radius" && (
        <div className="grid gap-3">
          <PlaceSearch<CommuneHit>
            kind="commune"
            placeholder="Centre : rechercher une commune"
            onPick={(c) => c.lat != null && c.lon != null && onChange({ ...value, center: { lat: c.lat, lon: c.lon, label: c.name } })}
          />
          {value.center.label && <p className="text-xs text-muted">Centre : <span className="text-fg">{value.center.label}</span></p>}
          <RadiusSlider value={value.radiusKm} max={100} onChange={(radiusKm) => onChange({ ...value, radiusKm })} />
          {value.center.label && <ZoneDrawMap value={[]} onChange={() => {}} circle={{ lat: value.center.lat, lon: value.center.lon, radiusKm: value.radiusKm }} />}
        </div>
      )}

      {value.mode === "address" && (
        <div className="grid gap-3">
          <PlaceSearch<AddressHit>
            kind="address"
            placeholder="Adresse précise (ex. 10 rue de la République, Lyon)"
            onPick={(a) => onChange({ ...value, address: { lat: a.lat, lon: a.lon, label: a.label, citycode: a.citycode } })}
          />
          {value.address.label && <p className="text-xs text-muted">Adresse : <span className="text-fg">{value.address.label}</span></p>}
          <RadiusSlider value={value.radiusKm} max={50} onChange={(radiusKm) => onChange({ ...value, radiusKm })} />
          {value.address.label && <ZoneDrawMap value={[]} onChange={() => {}} circle={{ lat: value.address.lat, lon: value.address.lon, radiusKm: value.radiusKm }} />}
        </div>
      )}

      {value.mode === "polygon" && (
        <div className="grid gap-2">
          <ZoneDrawMap value={value.polygon} onChange={(polygon) => onChange({ ...value, polygon })} />
          <Input value={value.label} onChange={(e) => onChange({ ...value, label: e.target.value.slice(0, 120) })} placeholder="Nom de la zone" />
        </div>
      )}

      {value.mode === "france" && (
        <div className="grid gap-2">
          <label className="flex items-center gap-2 text-[13px]">
            <Checkbox checked={value.includeOverseas} onCheckedChange={(v) => onChange({ ...value, includeOverseas: v === true })} />
            Inclure l&apos;outre-mer (Guadeloupe, Martinique, Guyane, La Réunion, Mayotte)
          </label>
          <p className="text-xs text-subtle">Recherche nationale découpée par département : elle peut être longue et sera plafonnée au nombre maximal de résultats choisi.</p>
        </div>
      )}
    </div>
  );
}
