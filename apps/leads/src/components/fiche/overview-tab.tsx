"use client";

import { CircleMinus, CirclePlus, ExternalLink, GitMerge, Info, Loader2, X } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { DataValue, PROVIDER_LABEL } from "@/components/data/badges";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardHeader, Progress, Skeleton } from "@/components/ui/misc";
import { Tooltip } from "@/components/ui/overlays";
import { ADMIN_STATUS, MERGE_REASON, type FicheData } from "@/domain/companies/fiche";
import { departmentLabel } from "@/domain/geo/france";
import { api } from "@/lib/api-client";
import { useAction } from "@/lib/use-action";
import { formatDate, formatDateTime } from "@/lib/utils";

const MiniMap = dynamic(() => import("./mini-map").then((m) => m.MiniMap), { ssr: false, loading: () => <Skeleton className="h-56 w-full" /> });

type ScoreDetails = { reasons?: { code: string; label: string; effect: "plus" | "minus" | "info" }[]; limits?: string[] };

const SUBSCORES = [
  { key: "score_site_creation", label: "Création de site", hint: "Aucun site officiel identifié, ou seulement une page de réseau social." },
  { key: "score_redesign", label: "Refonte", hint: "Site existant présentant des faiblesses mesurées." },
  { key: "score_social", label: "Réseaux sociaux", hint: "Présence sociale absente ou faible dans un secteur visuel." },
  { key: "score_seo", label: "Référencement local", hint: "Titres, descriptions et informations locales manquants." },
  { key: "score_communication", label: "Communication", hint: "Joignabilité et canaux de contact disponibles." },
] as const;

const LICENCE: Record<string, string> = {
  sirene: "Base SIRENE (INSEE) via l'API Recherche d'entreprises — Licence Ouverte Etalab 2.0.",
  osm: "© contributeurs OpenStreetMap — données sous licence ODbL (attribution et partage à l'identique).",
  website: "Informations publiées sur le site officiel de l'entreprise (robots.txt respecté).",
  manual: "Saisie manuelle dans WEB LEADS.",
};

export function OverviewTab({ data }: { data: FicheData }) {
  const c = data.company;
  const providers = new Set(data.sources.map((s) => s.provider));
  const sireneState = providers.has("sirene") ? "not_found" : "unknown";
  const details = (c.score_details ?? {}) as ScoreDetails;
  const admin = ADMIN_STATUS[c.admin_status] ?? ADMIN_STATUS.unknown!;

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="grid content-start gap-4">
        {data.mergeCandidates.length > 0 && <MergeCandidates data={data} />}

        <Card>
          <CardHeader title="Identité" description={providers.has("sirene") ? "Données du registre officiel SIRENE." : "Registre SIRENE non consulté pour cette fiche : identifiants inconnus."} />
          <dl className="grid gap-x-6 gap-y-3 p-4 sm:grid-cols-2">
            <Item label="Nom d'usage">{c.name}</Item>
            <Item label="Raison sociale">
              <DataValue value={c.legal_name} state={c.legal_name ? undefined : sireneState} />
            </Item>
            <Item label="Enseigne">
              <DataValue value={c.brand_name} state={c.brand_name ? undefined : sireneState} />
            </Item>
            <Item label="SIRET">
              <DataValue value={c.siret && <span className="tabular font-mono text-[12.5px]">{c.siret}</span>} state={c.siret ? undefined : sireneState} />
            </Item>
            <Item label="SIREN">
              <DataValue value={c.siren && <span className="tabular font-mono text-[12.5px]">{c.siren}</span>} state={c.siren ? undefined : sireneState} />
            </Item>
            <Item label="Activité (NAF)">
              <DataValue value={c.naf_code ? `${c.naf_code}${c.naf_label ? ` — ${c.naf_label}` : ""}` : null} state={c.naf_code ? undefined : sireneState} />
            </Item>
            <Item label="Catégorie WEB LEADS">
              <DataValue value={c.category_label} state={c.category_label ? undefined : "unknown"} />
            </Item>
            <Item label="État administratif">
              <Badge tone={admin.tone}>{admin.label}</Badge>
            </Item>
            <Item label="Date de création">
              <DataValue value={c.creation_date ? formatDate(c.creation_date) : null} state={c.creation_date ? undefined : sireneState} />
            </Item>
            <Item label="Tranche d'effectif déclarée">
              <DataValue value={c.employee_range} state={c.employee_range ? undefined : sireneState} />
            </Item>
            <Item label="Type d'établissement">
              {c.is_headquarters == null ? <DataValue state="unknown" /> : c.is_headquarters ? "Siège" : "Établissement secondaire"}
            </Item>
            <Item label="Forme juridique (code)">
              <DataValue value={c.legal_form_code} state={c.legal_form_code ? undefined : sireneState} />
            </Item>
          </dl>
          {c.commercial_opposition && (
            <p className="mx-4 mb-4 rounded-md bg-danger-wash px-3 py-2 text-xs text-danger-soft">
              Le registre signale une opposition à l&apos;utilisation des données à des fins de prospection : cette entreprise ne doit pas être démarchée.
            </p>
          )}
        </Card>

        <Card>
          <CardHeader title="Localisation" />
          <div className="grid gap-4 p-4 md:grid-cols-[1fr_1.2fr]">
            <dl className="grid content-start gap-3">
              <Item label="Adresse">
                <DataValue value={c.address_line} state={c.address_line ? undefined : "not_found"} />
              </Item>
              <Item label="Commune">
                <DataValue value={c.city ? `${c.postal_code ?? ""} ${c.city}`.trim() : null} state={c.city ? undefined : "not_found"} />
              </Item>
              <Item label="Département">{c.department_code ? departmentLabel(c.department_code) : <DataValue state="unknown" />}</Item>
              <Item label="Coordonnées">
                {c.latitude != null && c.longitude != null ? (
                  <span className="tabular text-xs text-muted">
                    {c.latitude.toFixed(5)}, {c.longitude.toFixed(5)}{" "}
                    <a className="text-primary-soft hover:underline" href={`https://www.openstreetmap.org/?mlat=${c.latitude}&mlon=${c.longitude}#map=18/${c.latitude}/${c.longitude}`} target="_blank" rel="noopener noreferrer">
                      OSM <ExternalLink className="inline size-3" />
                    </a>
                  </span>
                ) : (
                  <DataValue state="not_found" />
                )}
              </Item>
            </dl>
            {c.latitude != null && c.longitude != null ? (
              <MiniMap lat={c.latitude} lon={c.longitude} label={c.name} />
            ) : (
              <div className="flex h-56 items-center justify-center rounded-lg border border-dashed border-line text-xs text-subtle">Position géographique non disponible</div>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="Sources et traçabilité" description="Chaque donnée provient d'une source identifiée, datée et vérifiable." />
          {data.sources.length ? (
            <div className="overflow-x-auto">
              <table className="w-full text-[13px]">
                <thead>
                  <tr className="border-b border-line text-left text-xs text-subtle">
                    <th className="px-4 py-2 font-medium">Source</th>
                    <th className="px-4 py-2 font-medium">Identifiant</th>
                    <th className="px-4 py-2 font-medium">Première collecte</th>
                    <th className="px-4 py-2 font-medium">Dernière vérification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data.sources.map((s) => (
                    <tr key={s.id}>
                      <td className="px-4 py-2">
                        <Tooltip content={LICENCE[s.provider] ?? s.provider}>
                          <span className="inline-flex items-center gap-1 text-fg">
                            {PROVIDER_LABEL[s.provider] ?? s.provider}
                            <Info className="size-3 text-subtle" />
                          </span>
                        </Tooltip>
                      </td>
                      <td className="px-4 py-2">
                        {s.source_url ? (
                          <a href={s.source_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-mono text-xs text-primary-soft hover:underline">
                            {s.external_id}
                            <ExternalLink className="size-3" />
                          </a>
                        ) : (
                          <span className="font-mono text-xs text-muted">{s.external_id}</span>
                        )}
                      </td>
                      <td className="px-4 py-2 text-xs text-muted">{formatDateTime(s.fetched_at)}</td>
                      <td className="px-4 py-2 text-xs text-muted">{formatDateTime(s.last_verified_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="p-4 text-xs text-subtle">Aucune source enregistrée.</p>
          )}
          <div className="grid gap-1 border-t border-line px-4 py-3 text-xs text-subtle">
            {[...providers].map((p) => (LICENCE[p] ? <p key={p}>{LICENCE[p]}</p> : null))}
            <p>Fiche créée le {formatDateTime(c.first_seen_at)} · vue pour la dernière fois le {formatDateTime(c.last_seen_at)}.</p>
          </div>
        </Card>
      </div>

      <div className="grid content-start gap-4">
        <Card>
          <CardHeader
            title="Score d'opportunité"
            description={c.scored_at ? `Calculé le ${formatDateTime(c.scored_at)} (méthode v${c.score_version ?? 1})` : "Non calculé"}
          />
          <div className="grid gap-4 p-4">
            <div className="flex items-end gap-2">
              <span className="tabular text-4xl font-semibold tracking-tight text-fg">{c.score ?? "—"}</span>
              <span className="pb-1 text-sm text-subtle">/ 100</span>
            </div>
            <div className="grid gap-2.5">
              {SUBSCORES.map((s) => {
                const v = c[s.key];
                return (
                  <Tooltip key={s.key} content={s.hint}>
                    <div className="grid gap-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted">{s.label}</span>
                        <span className="tabular font-medium text-fg">{v ?? "—"}</span>
                      </div>
                      <Progress value={v ?? 0} />
                    </div>
                  </Tooltip>
                );
              })}
            </div>
            {details.reasons?.length ? (
              <div className="grid gap-1.5">
                <p className="text-xs font-medium text-muted">Raisons</p>
                <ul className="grid gap-1">
                  {details.reasons.map((r) => (
                    <li key={r.code} className="flex items-start gap-1.5 text-xs text-fg">
                      {r.effect === "plus" ? (
                        <CirclePlus className="mt-px size-3.5 shrink-0 text-success-soft" aria-label="Augmente le score" />
                      ) : r.effect === "minus" ? (
                        <CircleMinus className="mt-px size-3.5 shrink-0 text-danger-soft" aria-label="Diminue le score" />
                      ) : (
                        <Info className="mt-px size-3.5 shrink-0 text-subtle" aria-label="Information" />
                      )}
                      {r.label}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {details.limits?.length ? (
              <div className="grid gap-1 rounded-md bg-elevated px-3 py-2">
                <p className="text-xs font-medium text-muted">Limites</p>
                <ul className="list-disc space-y-0.5 pl-4 text-xs text-subtle">
                  {details.limits.map((l, i) => (
                    <li key={i}>{l}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </Card>

        <Card>
          <CardHeader title="Suivi commercial" />
          <dl className="grid gap-3 p-4">
            <Item label="Statut">{data.prospect ? (data.prospect.status?.label ?? "Sans statut") : "Non suivi"}</Item>
            <Item label="Dernier contact">{data.prospect?.last_contact_at ? formatDateTime(data.prospect.last_contact_at) : "—"}</Item>
            <Item label="Prochaine relance">{data.prospect?.next_follow_up_at ? formatDateTime(data.prospect.next_follow_up_at) : "—"}</Item>
            <Item label="Listes">
              {data.lists.length ? (
                <span className="flex flex-wrap gap-1">
                  {data.lists.map((l) => (
                    <Link key={l.id} href={`/lists/${l.id}`}>
                      <Badge tone="outline" className="hover:text-fg">
                        {l.name}
                      </Badge>
                    </Link>
                  ))}
                </span>
              ) : (
                "—"
              )}
            </Item>
          </dl>
        </Card>
      </div>
    </div>
  );
}

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-0.5">
      <dt className="text-xs text-subtle">{label}</dt>
      <dd className="text-[13px] text-fg">{children}</dd>
    </div>
  );
}

function MergeCandidates({ data }: { data: FicheData }) {
  const { busy, run } = useAction();
  return (
    <Card className="border-warning/30">
      <CardHeader
        title="Doublon possible"
        description="Ces fiches pourraient désigner le même établissement. Rien n'est fusionné sans votre confirmation (jamais sur le seul nom)."
      />
      <ul className="divide-y divide-line">
        {data.mergeCandidates.map((m) => (
          <li key={m.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              <Link href={`/prospects/${m.other.id}`} className="text-[13px] font-medium text-fg hover:underline">
                {m.other.name}
              </Link>
              <p className="text-xs text-subtle">
                {[m.other.address_line, m.other.postal_code, m.other.city].filter(Boolean).join(" · ") || "Adresse inconnue"}
                {m.other.siret ? ` · SIRET ${m.other.siret}` : ""}
                {m.other.website_domain ? ` · ${m.other.website_domain}` : ""}
              </p>
              <p className="text-xs text-warning-soft">{MERGE_REASON[m.reason] ?? m.reason}</p>
            </div>
            <Button
              size="sm"
              onClick={() => run(`merge-${m.id}`, () => api("/api/companies/merge", { body: { targetId: data.company.id, sourceId: m.other.id, candidateId: m.id } }), "Fiches fusionnées")}
              disabled={busy !== null}
            >
              {busy === `merge-${m.id}` ? <Loader2 className="size-4 animate-spin" /> : <GitMerge />}
              Fusionner ici
            </Button>
            <Button size="sm" variant="ghost" onClick={() => run(`dismiss-${m.id}`, () => api(`/api/merge-candidates/${m.id}`, { method: "DELETE" }), "Proposition écartée")} disabled={busy !== null}>
              <X />
              Pas le même
            </Button>
          </li>
        ))}
      </ul>
    </Card>
  );
}
