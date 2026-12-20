"use client";

import { CircleAlert, CircleCheck, CircleDashed, CircleSlash, Clock, KeyRound, Loader2, PlugZap } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge, Card } from "@/components/ui/misc";
import type { IntegrationState } from "@/domain/integrations";
import { api } from "@/lib/api-client";
import { useAction } from "@/lib/use-action";
import { formatDateTime, formatNumber } from "@/lib/utils";

const STATUS: Record<string, { label: string; tone: "green" | "red" | "orange" | "neutral" | "blue"; icon: React.ReactNode }> = {
  connected: { label: "Opérationnelle", tone: "green", icon: <CircleCheck /> },
  error: { label: "En erreur", tone: "red", icon: <CircleAlert /> },
  quota: { label: "Quota atteint", tone: "orange", icon: <Clock /> },
  not_configured: { label: "Non configurée", tone: "neutral", icon: <CircleSlash /> },
  never_used: { label: "Jamais utilisée", tone: "neutral", icon: <CircleDashed /> },
  available: { label: "Disponible", tone: "blue", icon: <CircleCheck /> },
};

/** État de santé des sources et services, issu des appels réels ; test de connexion à la demande. */
export function IntegrationsPanel({ integrations }: { integrations: IntegrationState[] }) {
  const { busy, run } = useAction();
  const [results, setResults] = useState<Record<string, { ok: boolean; message: string; latencyMs: number }>>({});

  return (
    <div className="grid gap-3">
      <p className="text-[13px] text-muted">
        Les états reflètent les derniers appels réellement effectués. Aucune clé n&apos;est affichée ni transmise au navigateur : elles se configurent uniquement dans les variables d&apos;environnement du
        serveur (Vercel › Settings › Environment Variables), puis redéploiement.
      </p>
      {integrations.map((i) => {
        const st = STATUS[i.status] ?? STATUS.never_used!;
        const r = results[i.id];
        return (
          <Card key={i.id}>
            <div className="flex flex-wrap items-start gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-[13px] font-semibold text-fg">{i.label}</h3>
                  <Badge tone={st.tone}>
                    {st.icon}
                    {st.label}
                  </Badge>
                  {i.keyRequired ? (
                    <Badge tone="outline">
                      <KeyRound />
                      Clé requise
                    </Badge>
                  ) : (
                    <Badge tone="outline">Sans clé</Badge>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-muted">{i.role}</p>
                <dl className="mt-2 grid gap-x-6 gap-y-1 text-xs sm:grid-cols-2">
                  <div>
                    <dt className="inline text-subtle">Point d&apos;accès : </dt>
                    <dd className="inline break-all font-mono text-[11px] text-muted">{i.endpoint}</dd>
                  </div>
                  <div>
                    <dt className="inline text-subtle">Appels aujourd&apos;hui : </dt>
                    <dd className="tabular inline text-muted">{formatNumber(i.callsToday)}</dd>
                  </div>
                  <div>
                    <dt className="inline text-subtle">Dernier succès : </dt>
                    <dd className="inline text-muted">{i.lastSuccessAt ? formatDateTime(i.lastSuccessAt) : "—"}</dd>
                  </div>
                  <div>
                    <dt className="inline text-subtle">Dernière erreur : </dt>
                    <dd className="inline text-muted">{i.lastErrorAt ? `${formatDateTime(i.lastErrorAt)}${i.lastErrorMessage ? ` — ${i.lastErrorMessage}` : ""}` : "—"}</dd>
                  </div>
                  {i.quotaResetAt && (
                    <div>
                      <dt className="inline text-subtle">Reprise prévue : </dt>
                      <dd className="inline text-muted">{formatDateTime(i.quotaResetAt)}</dd>
                    </div>
                  )}
                </dl>
                <details className="mt-2 text-xs">
                  <summary className="cursor-pointer text-primary-soft">Configuration et conditions d&apos;utilisation</summary>
                  <div className="mt-1.5 grid gap-1.5 rounded-md bg-elevated px-3 py-2 text-muted">
                    <p className="whitespace-pre-line">{i.setup}</p>
                    {i.envVars.length > 0 && (
                      <p>
                        Variables : {i.envVars.map((v) => <code key={v} className="mr-1 rounded bg-overlay px-1 font-mono text-[11px]">{v}</code>)}
                      </p>
                    )}
                    <p className="text-subtle">{i.terms}</p>
                  </div>
                </details>
                {r && (
                  <p className={r.ok ? "mt-2 text-xs text-success-soft" : "mt-2 text-xs text-danger-soft"}>
                    Test : {r.message} ({r.latencyMs} ms)
                  </p>
                )}
              </div>
              <Button
                size="sm"
                disabled={busy !== null || (i.id === "ai" && i.status === "not_configured")}
                onClick={async () => {
                  const res = await run(i.id, () => api<{ ok: boolean; message: string; latencyMs: number }>(`/api/integrations/${i.id}/test`, { method: "POST" }), null);
                  if (res) {
                    setResults((x) => ({ ...x, [i.id]: res }));
                    if (res.ok) toast.success(`${i.label} : connexion réussie`);
                    else toast.error(`${i.label} : ${res.message}`);
                  }
                }}
              >
                {busy === i.id ? <Loader2 className="size-4 animate-spin" /> : <PlugZap />}
                Tester
              </Button>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
