"use client";

import { ArrowUpRight, Building2, ShieldCheck, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CompanyPicker } from "@/components/companies/company-picker";
import { useCrmMeta } from "@/components/companies/use-crm-meta";
import { ScoreBadge, StatusBadge, WebsiteBadge } from "@/components/data/badges";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardHeader } from "@/components/ui/misc";
import { MESSAGE_STATUS, type FicheData } from "@/domain/companies/fiche";
import { CHANNELS, label } from "@/domain/messages/options";
import { formatDateTime } from "@/lib/utils";
import { AiPanel } from "./ai-panel";

export type AiSuggestion = { id: string; name: string; city: string | null; score: number | null; statusLabel: string | null; statusColor: string | null };
export type AiRecentMessage = { id: string; companyId: string; company: string; channel: string; status: string; createdAt: string; subject: string | null };

/** Assistant « WEB LEADS AI » : choix d'une entreprise puis analyses et messages fondés sur sa fiche. */
export function AiAssistantView({
  data,
  aiStatus,
  suggestions,
  recent,
}: {
  data: FicheData | null;
  aiStatus: { configured: boolean; provider?: string; model?: string; reason?: string };
  suggestions: AiSuggestion[];
  recent: AiRecentMessage[];
}) {
  const router = useRouter();
  const { statuses } = useCrmMeta();
  const c = data?.company;
  const blocked = Boolean(data?.prospect?.do_not_contact || c?.commercial_opposition);

  return (
    <div className="mx-auto grid w-full grid-cols-1 max-w-[1400px] gap-4 p-4 sm:p-6">
      <Card>
        <div className="flex flex-wrap items-center gap-3 px-4 py-3">
          <div className="flex size-8 items-center justify-center rounded-lg bg-primary-wash text-primary-soft">
            <Sparkles className="size-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-fg">WEB LEADS AI</p>
            <p className="text-xs text-subtle">
              {aiStatus.configured ? `Connecté (${aiStatus.provider}${aiStatus.model ? ` · ${aiStatus.model}` : ""}).` : (aiStatus.reason ?? "IA non configurée.")} Les réponses s&apos;appuient uniquement sur les données de la fiche et
              distinguent faits et hypothèses. Aucun message n&apos;est envoyé automatiquement.
            </p>
          </div>
          <div className="w-full sm:w-96">
            <CompanyPicker
              value={c ? { id: c.id, name: c.name, city: c.city, prospectId: data?.prospect?.id ?? null } : null}
              onChange={(v) => router.push(v ? `/ai-assistant?entreprise=${v.id}` : "/ai-assistant")}
            />
          </div>
        </div>
      </Card>

      {data && c ? (
        <>
          <Card>
            <div className="flex flex-wrap items-center gap-3 px-4 py-3">
              <Building2 className="size-4 text-subtle" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-medium text-fg">{c.name}</p>
                <p className="truncate text-xs text-subtle">{[c.category_label ?? c.naf_label, c.postal_code, c.city].filter(Boolean).join(" · ")}</p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <StatusBadge label={data.prospect ? (data.prospect.status?.label ?? "Sans statut") : null} color={data.prospect?.status?.color} />
                <ScoreBadge score={c.score} />
                <WebsiteBadge status={c.website_status} />
              </div>
              <Button asChild size="sm" variant="ghost">
                <Link href={`/prospects/${c.id}`}>
                  Ouvrir la fiche
                  <ArrowUpRight />
                </Link>
              </Button>
            </div>
          </Card>
          <AiPanel
            key={c.id}
            companyId={c.id}
            prospectId={data.prospect?.id ?? null}
            doNotContact={blocked}
            aiConfigured={aiStatus.configured}
            analyses={data.analyses}
            messages={data.messages}
            defaults={{ service: data.prospect?.target_service ?? data.settings?.default_service, tone: data.settings?.default_tone }}
            statuses={statuses}
          />
        </>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader title="Prospects prioritaires" description="Prospects suivis au meilleur score d'opportunité." />
            {suggestions.length ? (
              <ul className="divide-y divide-line">
                {suggestions.map((s) => (
                  <li key={s.id}>
                    <Link href={`/ai-assistant?entreprise=${s.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-hover">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] text-fg">{s.name}</span>
                        <span className="block truncate text-xs text-subtle">{s.city ?? "—"}</span>
                      </span>
                      <StatusBadge label={s.statusLabel ?? "Sans statut"} color={s.statusColor} />
                      <ScoreBadge score={s.score} />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-4 py-8 text-center text-xs text-subtle">Aucun prospect suivi pour l&apos;instant. Recherchez une entreprise ci-dessus ou lancez une recherche.</p>
            )}
          </Card>
          <Card>
            <CardHeader title="Derniers messages préparés" />
            {recent.length ? (
              <ul className="divide-y divide-line">
                {recent.map((m) => {
                  const st = MESSAGE_STATUS[m.status];
                  return (
                    <li key={m.id}>
                      <Link href={`/ai-assistant?entreprise=${m.companyId}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-hover">
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] text-fg">{m.company}</span>
                          <span className="block truncate text-xs text-subtle">
                            {label(CHANNELS, m.channel)}
                            {m.subject ? ` · ${m.subject}` : ""}
                          </span>
                        </span>
                        <Badge tone={st?.tone ?? "neutral"}>{st?.label ?? m.status}</Badge>
                        <span className="hidden text-xs text-subtle sm:inline">{formatDateTime(m.createdAt)}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="px-4 py-8 text-center text-xs text-subtle">Aucun message préparé.</p>
            )}
          </Card>
          <Card className="lg:col-span-2">
            <CardHeader title="Ce que fait l'assistant" />
            <div className="grid gap-3 p-4 text-[13px] text-muted sm:grid-cols-3">
              <p>
                <span className="font-medium text-fg">Analyses</span> — synthèse de l&apos;entreprise, besoins probables, angle d&apos;approche, préparation de rendez-vous et résumé d&apos;échange, avec faits
                sourcés et hypothèses séparés.
              </p>
              <p>
                <span className="font-medium text-fg">Messages</span> — e-mail, Instagram, LinkedIn, Facebook, script d&apos;appel et relance, adaptés au secteur, au service, au ton, à la longueur et à
                l&apos;objectif. À copier, modifier, enregistrer puis marquer « envoyé ».
              </p>
              <p className="flex gap-2">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-success-soft" />
                <span>
                  <span className="font-medium text-fg">Garde-fous</span> — aucune invention de chiffres ou d&apos;avis, aucun envoi automatique, messages bloqués pour les contacts opposés à la
                  prospection.
                </span>
              </p>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
