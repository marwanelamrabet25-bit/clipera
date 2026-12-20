"use client";

import { ChevronDown, Database, Filter, Loader2, MapPinned, Play, Save, Tags } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, Input, Label } from "@/components/ui/input";
import { Checkbox, Switch } from "@/components/ui/overlays";
import { POTENTIAL_LABEL } from "@/domain/search/list-query";
import { ResultFilters, SearchParams, searchName } from "@/domain/search/params";
import { api } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { CategoryPicker } from "./category-picker";
import { NlSearch, type SearchDraft } from "./nl-search";
import { emptyArea, ZonePicker } from "./zone-picker";

export const DEFAULT_PARAMS: SearchParams = {
  area: emptyArea("city"),
  categories: [],
  excludedCategories: [],
  allActivities: true,
  keyword: undefined,
  providers: ["sirene", "osm"],
  onlyActive: true,
  enrichWebsites: true,
  enrichLimit: 40,
  maxResults: 1500,
  forceRefresh: false,
  filters: ResultFilters.parse({}),
};

function Section({ icon, title, description, children, collapsible, defaultOpen = true }: { icon: React.ReactNode; title: string; description?: string; children: React.ReactNode; collapsible?: boolean; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="rounded-xl border border-line bg-surface">
      <button type="button" disabled={!collapsible} onClick={() => setOpen((o) => !o)} className="flex w-full items-center gap-2.5 px-4 py-3 text-left disabled:cursor-default" aria-expanded={open}>
        <span className="text-primary-soft [&_svg]:size-4">{icon}</span>
        <span className="flex-1">
          <span className="block text-[13px] font-semibold">{title}</span>
          {description && <span className="block text-xs text-subtle">{description}</span>}
        </span>
        {collapsible && <ChevronDown className={cn("size-4 text-subtle transition-transform", open && "rotate-180")} />}
      </button>
      {open && <div className="border-t border-line px-4 py-4">{children}</div>}
    </section>
  );
}

function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="grid gap-1.5">
      <Label>{label}</Label>
      <div className="flex w-fit items-center gap-0.5 rounded-lg border border-line p-0.5">
        {options.map((o) => (
          <button key={o.id} type="button" onClick={() => onChange(o.id)} className={cn("rounded-md px-2.5 py-1 text-xs", value === o.id ? "bg-overlay text-fg" : "text-muted hover:text-fg")} aria-pressed={value === o.id}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function SearchForm({ initial, onLaunched }: { initial?: SearchParams | null; onLaunched: (jobId: string) => void }) {
  const [p, setP] = useState<SearchParams>(initial ?? DEFAULT_PARAMS);
  const [busy, setBusy] = useState(false);
  const [saveName, setSaveName] = useState("");
  const [save, setSave] = useState(false);
  const set = <K extends keyof SearchParams>(k: K, v: SearchParams[K]) => setP((s) => ({ ...s, [k]: v }));
  const setF = <K extends keyof SearchParams["filters"]>(k: K, v: SearchParams["filters"][K]) => setP((s) => ({ ...s, filters: { ...s.filters, [k]: v } }));

  const parsed = SearchParams.safeParse(p);
  const areaIncomplete =
    (p.area.mode === "city" && !p.area.communes.length) ||
    (p.area.mode === "postal_code" && !p.area.postalCodes.length) ||
    (p.area.mode === "department" && !p.area.departments.length) ||
    (p.area.mode === "region" && !p.area.regions.length) ||
    (p.area.mode === "radius" && !p.area.center.label) ||
    (p.area.mode === "address" && !p.area.address.label) ||
    (p.area.mode === "polygon" && p.area.polygon.length < 3);
  const problem = areaIncomplete ? "Précisez la zone de recherche." : !parsed.success ? (parsed.error.issues[0]?.message ?? "Paramètres incomplets.") : null;

  function applyDraft(d: SearchDraft) {
    setP((s) => ({
      ...s,
      categories: d.categories.length ? d.categories : s.categories,
      excludedCategories: d.excludedCategories,
      keyword: d.keyword ?? undefined,
      allActivities: d.categories.length === 0 && !d.keyword,
      area: d.area ?? s.area,
      filters: { ...s.filters, ...(ResultFilters.partial().safeParse(d.filters).data ?? {}) },
    }));
    toast.message("Brouillon appliqué : vérifiez le formulaire puis lancez la recherche.");
  }

  async function launch() {
    if (!parsed.success || areaIncomplete) return;
    setBusy(true);
    try {
      const r = await api<{ job: { id: string } }>("/api/search/jobs", { body: { params: parsed.data, save, name: saveName.trim() || undefined } });
      toast.success(save ? "Recherche enregistrée et lancée" : "Recherche lancée");
      onLaunched(r.job.id);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-4">
      <NlSearch onApply={applyDraft} />

      <Section icon={<MapPinned />} title="Zone" description="Ville, code postal, département, région, rayon, adresse, zone dessinée ou France entière">
        <ZonePicker value={p.area} onChange={(area) => set("area", area)} />
      </Section>

      <Section icon={<Tags />} title="Activités" description="Catalogue de secteurs (codes NAF officiels + étiquettes OpenStreetMap), favoris et exclusions">
        <div className="grid gap-4">
          <CategoryPicker included={p.categories} excluded={p.excludedCategories} allActivities={p.allActivities} onChange={(v) => setP((s) => ({ ...s, ...v }))} />
          <Field label="Mot-clé (facultatif)" hint="Filtre sur le nom de l'entreprise. Pour un SIREN/SIRET, utilisez la recherche globale (⌘K).">
            <Input value={p.keyword ?? ""} onChange={(e) => set("keyword", e.target.value || undefined)} placeholder="ex. bio, pizza, vegan…" maxLength={60} />
          </Field>
        </div>
      </Section>

      <Section icon={<Filter />} title="Filtres commerciaux" description="Appliqués à l'affichage des résultats (modifiables ensuite)" collapsible defaultOpen={false}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Segmented label="Site internet" value={p.filters.website} onChange={(v) => setF("website", v)} options={[{ id: "any", label: "Indifférent" }, { id: "with", label: "Avec site" }, { id: "without", label: "Sans site trouvé" }]} />
          <Segmented label="Réseaux sociaux" value={p.filters.social} onChange={(v) => setF("social", v)} options={[{ id: "any", label: "Indifférent" }, { id: "with", label: "Avec" }, { id: "without", label: "Aucun trouvé" }]} />
          <div className="grid gap-2">
            {(
              [
                ["phone", "Téléphone trouvé"],
                ["email", "E-mail trouvé"],
                ["notMobileFriendly", "Site non adapté au mobile (après analyse)"],
                ["limitedPresence", "Présence en ligne limitée"],
                ["hideDoNotContact", "Masquer les contacts opposés"],
              ] as const
            ).map(([k, label]) => (
              <label key={k} className="flex items-center gap-2 text-[13px]">
                <Checkbox checked={p.filters[k]} onCheckedChange={(v) => setF(k, v === true)} />
                {label}
              </label>
            ))}
          </div>
          <div className="grid content-start gap-3">
            <div className="grid gap-1.5">
              <Label>Potentiel</Label>
              <div className="flex flex-wrap gap-1.5">
                {(["site_creation", "redesign", "social"] as const).map((k) => {
                  const on = p.filters.potential.includes(k);
                  return (
                    <button key={k} type="button" onClick={() => setF("potential", on ? p.filters.potential.filter((x) => x !== k) : [...p.filters.potential, k])} className={cn("rounded-md border px-2 py-1 text-xs", on ? "border-primary-line bg-primary-wash text-primary-soft" : "border-line text-muted")} aria-pressed={on}>
                      {POTENTIAL_LABEL[k]}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="grid gap-1.5">
              <div className="flex justify-between">
                <Label>Score minimum</Label>
                <span className="tabular text-xs">{p.filters.minScore}</span>
              </div>
              <input type="range" min={0} max={100} step={5} value={p.filters.minScore} onChange={(e) => setF("minScore", Number(e.target.value))} className="accent-[#3b82f6]" aria-label="Score minimum" />
            </div>
          </div>
        </div>
      </Section>

      <Section icon={<Database />} title="Sources et limites" description="Connecteurs interrogés, enrichissement, plafond" collapsible defaultOpen={false}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label>Sources</Label>
            {(
              [
                ["sirene", "Registre SIRENE (officiel)", "Établissements, activité, adresse, situation administrative"],
                ["osm", "OpenStreetMap", "Commerces cartographiés : GPS, téléphone, site, réseaux"],
              ] as const
            ).map(([id, label, hint]) => {
              const on = p.providers.includes(id);
              return (
                <label key={id} className="flex items-start gap-2 rounded-lg border border-line p-2.5">
                  <Switch checked={on} onCheckedChange={(v) => set("providers", v ? [...new Set([...p.providers, id])] : p.providers.filter((x) => x !== id))} />
                  <span>
                    <span className="block text-[13px]">{label}</span>
                    <span className="block text-xs text-subtle">{hint}</span>
                  </span>
                </label>
              );
            })}
            <label className="flex items-center gap-2 text-[13px]">
              <Checkbox checked={p.onlyActive} onCheckedChange={(v) => set("onlyActive", v === true)} />
              Établissements actifs uniquement
            </label>
          </div>
          <div className="grid content-start gap-3">
            <label className="flex items-center gap-2 text-[13px]">
              <Switch checked={p.enrichWebsites} onCheckedChange={(v) => set("enrichWebsites", v)} />
              Analyser les sites officiels trouvés
            </label>
            {p.enrichWebsites && (
              <Field label="Nombre maximal de sites analysés" hint="Les sites sont analysés par ordre de score, dans le respect de robots.txt.">
                <Input type="number" min={0} max={150} value={p.enrichLimit} onChange={(e) => set("enrichLimit", Math.max(0, Math.min(150, Number(e.target.value) || 0)))} />
              </Field>
            )}
            <Field label="Plafond de résultats" hint="La collecte s'arrête au-delà et la recherche l'indique.">
              <Input type="number" min={25} max={20000} step={25} value={p.maxResults} onChange={(e) => set("maxResults", Math.max(25, Math.min(20000, Number(e.target.value) || 25)))} />
            </Field>
            <label className="flex items-center gap-2 text-[13px]">
              <Checkbox checked={p.forceRefresh} onCheckedChange={(v) => set("forceRefresh", v === true)} />
              Ignorer le cache (interroger à nouveau les sources)
            </label>
          </div>
        </div>
      </Section>

      <div className="sticky bottom-0 z-10 -mx-1 flex flex-wrap items-center gap-3 rounded-xl border border-line bg-elevated/95 px-4 py-3 backdrop-blur">
        <label className="flex items-center gap-2 text-[13px]">
          <Checkbox checked={save} onCheckedChange={(v) => setSave(v === true)} />
          <Save className="size-3.5 text-subtle" /> Enregistrer
        </label>
        {save && <Input className="w-64" value={saveName} onChange={(e) => setSaveName(e.target.value)} placeholder={parsed.success ? searchName(parsed.data) : "Nom de la recherche"} maxLength={120} />}
        <p className="ml-auto text-xs text-subtle">{problem ?? "Prêt : les sources activées seront interrogées en tâche de fond."}</p>
        <Button onClick={launch} disabled={busy || !!problem}>
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />}
          Lancer la recherche
        </Button>
      </div>
    </div>
  );
}
