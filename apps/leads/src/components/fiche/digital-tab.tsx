"use client";

import { CircleCheck, CircleX, ExternalLink, Loader2, ScanSearch, TriangleAlert } from "lucide-react";
import { DataValue, WebsiteBadge } from "@/components/data/badges";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardHeader, EmptyState } from "@/components/ui/misc";
import type { FicheData } from "@/domain/companies/fiche";
import { NETWORK_LABEL } from "@/domain/messages/facts";
import { api } from "@/lib/api-client";
import { useAction } from "@/lib/use-action";
import { formatDateTime, formatNumber } from "@/lib/utils";

type Finding = { code: string; label: string; severity?: "high" | "medium" | "low" };

const OUTCOME: Record<string, { label: string; tone: "green" | "orange" | "red" | "neutral"; hint: string }> = {
  ok: { label: "Analyse réussie", tone: "green", hint: "" },
  unreachable: { label: "Site inaccessible", tone: "orange", hint: "Le site n'a pas répondu lors de l'analyse. Cela peut être temporaire : relancez plus tard avant de conclure." },
  blocked_by_robots: { label: "Analyse refusée par robots.txt", tone: "neutral", hint: "Le fichier robots.txt du site interdit l'exploration : WEB LEADS respecte ce choix et n'a rien analysé." },
  error: { label: "Erreur d'analyse", tone: "red", hint: "L'analyse n'a pas pu aboutir." },
};

const SEVERITY = { high: "red", medium: "orange", low: "neutral" } as const;

export function DigitalTab({ data }: { data: FicheData }) {
  const { busy, run } = useAction();
  const c = data.company;
  const latest = data.audits[0] ?? null;
  const out = latest ? (OUTCOME[latest.outcome] ?? OUTCOME.error!) : null;
  const issues = (latest?.issues as Finding[] | null) ?? [];
  const positives = (latest?.positives as Finding[] | null) ?? [];
  const hasSite = Boolean(c.website_url);

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="grid content-start gap-4">
        <Card>
          <CardHeader
            title="Analyse du site officiel"
            description="Analyse légère et respectueuse : robots.txt respecté, 3 pages au maximum, aucune soumission de formulaire."
            actions={
              <Button
                size="sm"
                variant={latest ? "secondary" : "primary"}
                disabled={!hasSite || busy !== null}
                title={hasSite ? undefined : "Ajoutez d'abord le site dans l'onglet Contact"}
                onClick={() => run("audit", () => api("/api/companies/" + c.id + "/audit", { method: "POST" }), "Analyse terminée (score recalculé)")}
              >
                {busy === "audit" ? <Loader2 className="size-4 animate-spin" /> : <ScanSearch />}
                {latest ? "Relancer l'analyse" : "Analyser le site"}
              </Button>
            }
          />
          {!hasSite ? (
            <EmptyState
              icon={<ScanSearch />}
              title="Aucun site officiel connu"
              description={
                c.website_status === "none_found"
                  ? "Aucun site mentionné dans les sources consultées (ce n'est pas une preuve d'absence). Si vous en trouvez un, ajoutez-le dans l'onglet Contact."
                  : "La présence web n'a pas été déterminée. Ajoutez le site dans l'onglet Contact pour l'analyser."
              }
            />
          ) : !latest ? (
            <EmptyState icon={<ScanSearch />} title="Site jamais analysé" description="Lancez l'analyse pour mesurer HTTPS, adaptation mobile, temps de réponse, balises et informations de contact." />
          ) : (
            <div className="grid gap-4 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={out!.tone}>{out!.label}</Badge>
                <span className="text-xs text-subtle">
                  {formatDateTime(latest.analyzed_at)} · {latest.pages_analyzed} page(s) analysée(s)
                </span>
                {latest.final_url && (
                  <a href={latest.final_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-primary-soft hover:underline">
                    {latest.final_url}
                    <ExternalLink className="size-3" />
                  </a>
                )}
              </div>
              {out!.hint && <p className="rounded-md bg-elevated px-3 py-2 text-xs text-muted">{out!.hint}{latest.error_message ? ` (${latest.error_message})` : ""}</p>}
              {latest.outcome === "ok" && (
                <>
                  <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2 xl:grid-cols-3">
                    <Metric label="Connexion sécurisée (HTTPS)" value={latest.https} />
                    <Metric label="Adapté au mobile (balise viewport)" value={latest.has_viewport} />
                    <Metric label="Formulaire de contact" value={latest.has_contact_form} />
                    <Metric label="Informations locales (adresse, horaires)" value={latest.has_local_info} />
                    <Item label="Temps de réponse">{latest.response_ms != null ? `${formatNumber(latest.response_ms)} ms` : <DataValue state="unknown" />}</Item>
                    <Item label="Code HTTP">{latest.http_status ?? <DataValue state="unknown" />}</Item>
                    <Item label="Poids de la page d'accueil">{latest.page_bytes != null ? `${formatNumber(Math.round(latest.page_bytes / 1024))} Ko` : <DataValue state="unknown" />}</Item>
                    <Item label="Année du copyright">{latest.copyright_year ?? <DataValue state="not_found" />}</Item>
                    <Item label="CMS détecté">{latest.cms ?? <DataValue state="not_found" />}</Item>
                    <Item label="Titres H1">{latest.h1_count ?? <DataValue state="unknown" />}</Item>
                    <Item label="Téléphones / e-mails trouvés">
                      {latest.phones_found ?? 0} / {latest.emails_found ?? 0}
                    </Item>
                    <Item label="Liens vers réseaux sociaux">{latest.social_links_found ?? 0}</Item>
                  </dl>
                  <div className="grid gap-1">
                    <p className="text-xs text-subtle">Titre de la page</p>
                    <p className="text-[13px] text-fg">{latest.title || <DataValue state="not_found" />}</p>
                    <p className="mt-2 text-xs text-subtle">Description pour les moteurs de recherche</p>
                    <p className="text-[13px] text-fg">{latest.meta_description || <DataValue state="not_found" />}</p>
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="grid content-start gap-1.5">
                      <p className="text-xs font-medium text-muted">Points à améliorer ({issues.length})</p>
                      {issues.length ? (
                        <ul className="grid gap-1.5">
                          {issues.map((i) => (
                            <li key={i.code} className="flex items-start gap-1.5 text-[13px] text-fg">
                              <TriangleAlert className="mt-0.5 size-3.5 shrink-0 text-warning-soft" />
                              <span className="flex-1">{i.label}</span>
                              {i.severity && <Badge tone={SEVERITY[i.severity]}>{i.severity === "high" ? "Important" : i.severity === "medium" ? "Moyen" : "Mineur"}</Badge>}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs text-subtle">Aucun point faible mesuré.</p>
                      )}
                    </div>
                    <div className="grid content-start gap-1.5">
                      <p className="text-xs font-medium text-muted">Points positifs ({positives.length})</p>
                      <ul className="grid gap-1.5">
                        {positives.map((i) => (
                          <li key={i.code} className="flex items-start gap-1.5 text-[13px] text-fg">
                            <CircleCheck className="mt-0.5 size-3.5 shrink-0 text-success-soft" />
                            {i.label}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  <p className="text-xs text-subtle">Mesures techniques automatiques et ponctuelles : elles ne jugent ni le design ni le contenu. Vérifiez visuellement avant d&apos;en parler au prospect.</p>
                </>
              )}
            </div>
          )}
        </Card>

        {data.audits.length > 1 && (
          <Card>
            <CardHeader title="Historique des analyses" />
            <div className="overflow-x-auto">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="border-b border-line text-left text-xs text-subtle">
                  <th className="px-4 py-2 font-medium">Date</th>
                  <th className="px-4 py-2 font-medium">Résultat</th>
                  <th className="px-4 py-2 font-medium">Temps de réponse</th>
                  <th className="px-4 py-2 font-medium">Points à améliorer</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.audits.map((a) => (
                  <tr key={a.id}>
                    <td className="px-4 py-2 text-xs text-muted">{formatDateTime(a.analyzed_at)}</td>
                    <td className="px-4 py-2">
                      <Badge tone={(OUTCOME[a.outcome] ?? OUTCOME.error!).tone}>{(OUTCOME[a.outcome] ?? OUTCOME.error!).label}</Badge>
                    </td>
                    <td className="tabular px-4 py-2 text-xs text-muted">{a.response_ms != null ? `${formatNumber(a.response_ms)} ms` : "—"}</td>
                    <td className="tabular px-4 py-2 text-xs text-muted">{Array.isArray(a.issues) ? a.issues.length : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </Card>
        )}
      </div>

      <div className="grid content-start gap-4">
        <Card>
          <CardHeader title="Présence web" />
          <dl className="grid gap-3 p-4">
            <Item label="Statut du site">
              <WebsiteBadge status={c.website_status} />
            </Item>
            <Item label="Domaine">{c.website_domain ?? <DataValue state={c.website_status === "unknown" ? "unknown" : "not_found"} />}</Item>
            <Item label="Adapté au mobile">{c.mobile_friendly == null ? <DataValue state="unknown" /> : c.mobile_friendly ? "Oui (balise viewport)" : "Non détecté"}</Item>
            <Item label="Dernière analyse">{c.last_audit_at ? formatDateTime(c.last_audit_at) : "Jamais"}</Item>
          </dl>
        </Card>
        <Card>
          <CardHeader title="Réseaux sociaux" description="Liens trouvés dans les sources ou ajoutés par vous (aucune connexion aux plateformes)." />
          <div className="p-4">
            {data.socials.length ? (
              <ul className="grid gap-1.5">
                {data.socials.map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-2 text-[13px]">
                    <span className="text-muted">{NETWORK_LABEL[s.network] ?? s.network}</span>
                    <a href={s.url} target="_blank" rel="noopener noreferrer" className="truncate text-primary-soft hover:underline">
                      {s.handle ? `@${s.handle}` : s.url}
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <DataValue state="not_found" />
            )}
          </div>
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

function Metric({ label, value }: { label: string; value: boolean | null }) {
  return (
    <Item label={label}>
      {value == null ? (
        <DataValue state="unknown" />
      ) : value ? (
        <span className="inline-flex items-center gap-1 text-success-soft">
          <CircleCheck className="size-3.5" />
          Oui
        </span>
      ) : (
        <span className="inline-flex items-center gap-1 text-danger-soft">
          <CircleX className="size-3.5" />
          Non
        </span>
      )}
    </Item>
  );
}
