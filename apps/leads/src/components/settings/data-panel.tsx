"use client";

import { Eraser, Loader2, Plus, ShieldBan, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, NativeSelect } from "@/components/ui/input";
import { Badge, Card, CardHeader } from "@/components/ui/misc";
import { api } from "@/lib/api-client";
import { useAction } from "@/lib/use-action";
import { formatDateTime } from "@/lib/utils";

export type SuppressionRow = { id: string; kind: string; value: string; reason: string; source: string; created_at: string };
export type AuditRow = { id: number; action: string; entity_type: string | null; created_at: string; details: unknown };

const KIND_LABEL: Record<string, string> = { siret: "SIRET", siren: "SIREN", email: "E-mail", phone: "Téléphone", domain: "Domaine" };
const SOURCE_LABEL: Record<string, string> = { user: "Ajout manuel", request: "Demande reçue", sirene_opposition: "Opposition au registre" };

/** Conservation des données, liste d'opposition et journal d'audit (RGPD). */
export function DataPanel({ retentionMonths, suppression, audit }: { retentionMonths: number; suppression: SuppressionRow[]; audit: AuditRow[] }) {
  const { busy, run } = useAction();
  const [months, setMonths] = useState(retentionMonths);
  const [kind, setKind] = useState("siret");
  const [value, setValue] = useState("");
  const [reason, setReason] = useState("");
  const [source, setSource] = useState<"user" | "request">("request");
  const [lastRun, setLastRun] = useState<{ months: number; results: number; companies: number; cache: number } | null>(null);

  return (
    <div className="grid gap-4">
      <Card>
        <CardHeader title="Durée de conservation" description="Les résultats de recherche et les fiches jamais suivies non revues depuis cette durée peuvent être purgés. Les prospects suivis sont conservés." />
        <div className="flex flex-wrap items-end gap-3 p-4">
          <Field label="Conserver pendant (mois)">
            <Input type="number" min={6} max={120} value={months} onChange={(e) => setMonths(Math.max(6, Math.min(120, Number(e.target.value) || 6)))} className="w-32" />
          </Field>
          <Button size="sm" disabled={months === retentionMonths || busy !== null} onClick={() => run("ret", () => api("/api/settings", { method: "PATCH", body: { retention_months: months } }), "Durée enregistrée")}>
            Enregistrer
          </Button>
          <Button
            size="sm"
            variant="danger-ghost"
            disabled={busy !== null}
            onClick={async () => {
              if (!confirm(`Purger maintenant les données de plus de ${retentionMonths} mois (résultats de recherche, fiches jamais suivies, cache expiré) ? Action irréversible.`)) return;
              const r = await run("purge", () => api<{ result: { months: number; results: number; companies: number; cache: number } }>("/api/retention", { method: "POST" }), "Purge effectuée");
              if (r) setLastRun(r.result);
            }}
          >
            {busy === "purge" ? <Loader2 className="size-4 animate-spin" /> : <Eraser />}
            Appliquer maintenant
          </Button>
          {lastRun && (
            <p className="text-xs text-muted">
              Supprimés : {lastRun.results} résultat(s), {lastRun.companies} fiche(s), {lastRun.cache} entrée(s) de cache.
            </p>
          )}
        </div>
      </Card>

      <Card>
        <CardHeader
          title="Liste d'opposition"
          description="Identifiants à ne plus jamais collecter ni contacter (demandes d'opposition, suppressions). Les recherches excluent automatiquement ces entreprises."
        />
        <form
          className="grid gap-3 border-b border-line p-4 sm:grid-cols-[140px_1fr_1fr_160px_auto] sm:items-end"
          onSubmit={async (e) => {
            e.preventDefault();
            const r = await run("sup", () => api("/api/suppression", { body: { kind, value: value.trim(), reason: reason.trim(), source } }), "Ajouté à la liste d'opposition");
            if (r) {
              setValue("");
              setReason("");
            }
          }}
        >
          <Field label="Type">
            <NativeSelect value={kind} onChange={(e) => setKind(e.target.value)}>
              {Object.entries(KIND_LABEL).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field label="Valeur">
            <Input value={value} onChange={(e) => setValue(e.target.value)} required minLength={3} maxLength={320} />
          </Field>
          <Field label="Motif">
            <Input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} placeholder="ex. Refus exprimé par téléphone" />
          </Field>
          <Field label="Origine">
            <NativeSelect value={source} onChange={(e) => setSource(e.target.value as "user" | "request")}>
              <option value="request">Demande reçue</option>
              <option value="user">Ajout manuel</option>
            </NativeSelect>
          </Field>
          <Button type="submit" size="sm" disabled={busy !== null || value.trim().length < 3}>
            {busy === "sup" ? <Loader2 className="size-4 animate-spin" /> : <Plus />}
            Ajouter
          </Button>
        </form>
        {suppression.length ? (
          <ul className="max-h-96 divide-y divide-line overflow-y-auto">
            {suppression.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center gap-2 px-4 py-2">
                <ShieldBan className="size-3.5 text-danger-soft" />
                <Badge tone="outline">{KIND_LABEL[s.kind] ?? s.kind}</Badge>
                <span className="font-mono text-xs text-fg">{s.value}</span>
                <span className="text-xs text-subtle">
                  {SOURCE_LABEL[s.source] ?? s.source}
                  {s.reason ? ` · ${s.reason}` : ""} · {formatDateTime(s.created_at)}
                </span>
                <Button
                  size="icon-sm"
                  variant="ghost"
                  className="ml-auto"
                  aria-label="Retirer de la liste d'opposition"
                  onClick={() => {
                    if (confirm("Retirer cet identifiant de la liste d'opposition ? Il pourra de nouveau être collecté.")) void run(`rm-${s.id}`, () => api(`/api/suppression/${s.id}`, { method: "DELETE" }), "Retiré de la liste");
                  }}
                >
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-4 py-6 text-center text-xs text-subtle">Liste vide.</p>
        )}
      </Card>

      <Card>
        <CardHeader title="Journal d'audit" description="50 dernières opérations sensibles (exports, suppressions, fusions, oppositions…). Journal en ajout seul." />
        {audit.length ? (
          <ul className="max-h-96 divide-y divide-line overflow-y-auto">
            {audit.map((a) => (
              <li key={a.id} className="flex items-center gap-3 px-4 py-1.5 text-xs">
                <span className="tabular w-32 shrink-0 text-subtle">{formatDateTime(a.created_at)}</span>
                <span className="font-mono text-muted">{a.action}</span>
                {a.details ? <span className="truncate text-subtle">{JSON.stringify(a.details)}</span> : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-4 py-6 text-center text-xs text-subtle">Aucune opération journalisée.</p>
        )}
      </Card>
    </div>
  );
}
