"use client";

import { AlertTriangle, CheckCircle2, HelpCircle, Loader2, Sparkles, Wand2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/misc";
import type { SearchArea } from "@/domain/search/params";
import { api } from "@/lib/api-client";
import type { CommuneHit } from "./commune-search";

export type SearchDraft = {
  engine: "ai" | "rules";
  categories: string[];
  excludedCategories: string[];
  keyword: string | null;
  area: SearchArea | null;
  filters: Record<string, unknown>;
  understood: string[];
  unsupported: string[];
  clarification: string | null;
  cityChoices: { query: string; options: CommuneHit[] }[];
};

/**
 * Recherche en langage naturel : produit un brouillon affiché à l'utilisateur.
 * Rien n'est lancé tant qu'il n'a pas appliqué puis validé le formulaire.
 */
export function NlSearch({ onApply }: { onApply: (d: SearchDraft) => void }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState<SearchDraft | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function analyze() {
    if (text.trim().length < 3) return;
    setBusy(true);
    setError(null);
    try {
      const r = await api<{ draft: SearchDraft }>("/api/ai/parse-search", { body: { text } });
      setDraft(r.draft);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function chooseCity(query: string, c: CommuneHit) {
    if (!draft) return;
    const ref = { code: c.code, name: c.name, postalCodes: c.postalCodes, lat: c.lat, lon: c.lon, departmentCode: c.departmentCode };
    const rest = draft.cityChoices.filter((x) => x.query !== query);
    const prev = draft.area?.mode === "city" ? draft.area.communes : [];
    setDraft({ ...draft, cityChoices: rest, area: { mode: "city", communes: [...prev, ref] }, clarification: rest.length ? draft.clarification : draft.categories.length ? null : draft.clarification });
  }

  return (
    <div className="rounded-xl border border-line bg-surface p-3">
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void analyze();
        }}
      >
        <div className="relative flex-1">
          <Sparkles className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-primary-soft" />
          <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Décrivez votre recherche : « restaurants sans site internet à Lyon », « garages dans le 69 avec téléphone »…" className="h-9 pl-8" maxLength={500} />
        </div>
        <Button type="submit" variant="secondary" className="h-9" disabled={busy || text.trim().length < 3}>
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Wand2 className="size-4" />}
          Analyser
        </Button>
      </form>
      {error && <p className="mt-2 text-xs text-danger-soft">{error}</p>}
      {draft && (
        <div className="mt-3 grid gap-2 rounded-lg border border-line bg-elevated/60 p-3 text-[13px] animate-fade-in">
          <div className="flex items-center gap-2 text-xs text-muted">
            <Badge tone={draft.engine === "ai" ? "violet" : "neutral"}>{draft.engine === "ai" ? "Interprété par l'IA" : "Analyse sans IA"}</Badge>
            Vérifiez avant d&apos;appliquer : rien n&apos;est lancé automatiquement.
          </div>
          {draft.understood.length > 0 && (
            <ul className="grid gap-1">
              {draft.understood.map((u) => (
                <li key={u} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-success-soft" /> {u}
                </li>
              ))}
            </ul>
          )}
          {draft.unsupported.length > 0 && (
            <ul className="grid gap-1">
              {draft.unsupported.map((u) => (
                <li key={u} className="flex items-start gap-2 text-warning-soft">
                  <AlertTriangle className="mt-0.5 size-3.5 shrink-0" /> Non pris en charge : {u}
                </li>
              ))}
            </ul>
          )}
          {draft.cityChoices.map((c) => (
            <div key={c.query}>
              <p className="mb-1 text-xs text-muted">Quelle commune pour « {c.query} » ?</p>
              <div className="flex flex-wrap gap-1.5">
                {c.options.map((o) => (
                  <button key={o.code} type="button" onClick={() => chooseCity(c.query, o)} className="rounded-md border border-line px-2 py-1 text-xs hover:border-primary-line hover:text-fg">
                    {o.name} ({o.departmentCode})
                  </button>
                ))}
                {!c.options.length && <span className="text-xs text-subtle">Référentiel indisponible : choisissez la ville dans le formulaire.</span>}
              </div>
            </div>
          ))}
          {draft.clarification && (
            <p className="flex items-start gap-2 text-primary-soft">
              <HelpCircle className="mt-0.5 size-3.5 shrink-0" /> {draft.clarification}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="ghost" onClick={() => setDraft(null)}>
              Ignorer
            </Button>
            <Button size="sm" onClick={() => onApply(draft)} disabled={!draft.categories.length && !draft.keyword && !draft.area}>
              Appliquer au formulaire
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
