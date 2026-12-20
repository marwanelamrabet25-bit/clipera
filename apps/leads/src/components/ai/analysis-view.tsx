import { CircleAlert, CircleCheck, CircleHelp, Lightbulb, ListChecks, MessageCircleQuestion, Target } from "lucide-react";
import { Badge } from "@/components/ui/misc";
import type { AnalysisResult } from "@/domain/companies/fiche";
import { formatDateTime } from "@/lib/utils";

const PRIORITY_TONE = { haute: "red", moyenne: "orange", basse: "neutral" } as const;

/** Rendu d'une analyse IA : faits sourcés et hypothèses clairement séparés. */
export function AnalysisView({ result, meta }: { result: AnalysisResult; meta?: { model?: string | null; createdAt?: string | null } }) {
  return (
    <div className="grid gap-4">
      <div>
        <h3 className="text-sm font-semibold text-fg">{result.title}</h3>
        <p className="mt-1 text-[13px] leading-relaxed text-muted">{result.summary}</p>
      </div>

      <Section icon={<CircleCheck className="text-success-soft" />} title="Faits établis" hint="Issus des données de la fiche, avec leur source.">
        {result.facts.length ? (
          <ul className="grid gap-1.5">
            {result.facts.map((f, i) => (
              <li key={i} className="flex items-start justify-between gap-3 text-[13px] text-fg">
                <span>{f.statement}</span>
                <Badge tone="outline" className="shrink-0">
                  {f.source}
                </Badge>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>Aucun fait exploitable dans la fiche.</Empty>
        )}
      </Section>

      <Section icon={<CircleHelp className="text-warning-soft" />} title="Hypothèses à vérifier" hint="Déductions plausibles, non confirmées : à valider avec l'entreprise.">
        {result.hypotheses.length ? (
          <ul className="grid gap-2">
            {result.hypotheses.map((h, i) => (
              <li key={i} className="text-[13px]">
                <p className="text-fg">{h.statement}</p>
                <p className="text-xs text-subtle">Fondement : {h.basis}</p>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>Aucune hypothèse.</Empty>
        )}
      </Section>

      {result.recommendations.length > 0 && (
        <Section icon={<Lightbulb className="text-primary-soft" />} title="Recommandations">
          <ul className="grid gap-2">
            {result.recommendations.map((r, i) => (
              <li key={i} className="rounded-md border border-line bg-elevated px-3 py-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[13px] font-medium text-fg">{r.title}</p>
                  <Badge tone={PRIORITY_TONE[r.priority] ?? "neutral"}>Priorité {r.priority}</Badge>
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-muted">{r.detail}</p>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {result.questions.length > 0 && (
        <Section icon={<MessageCircleQuestion className="text-muted" />} title="Questions à poser">
          <ul className="list-disc space-y-1 pl-5 text-[13px] text-fg">
            {result.questions.map((q, i) => (
              <li key={i}>{q}</li>
            ))}
          </ul>
        </Section>
      )}

      {result.nextAction && (
        <Section icon={<Target className="text-primary-soft" />} title="Prochaine action conseillée">
          <p className="text-[13px] text-fg">{result.nextAction}</p>
        </Section>
      )}

      {result.missing.length > 0 && (
        <Section icon={<ListChecks className="text-muted" />} title="Informations manquantes">
          <ul className="list-disc space-y-1 pl-5 text-[13px] text-muted">
            {result.missing.map((m, i) => (
              <li key={i}>{m}</li>
            ))}
          </ul>
        </Section>
      )}

      <p className="flex items-center gap-1.5 border-t border-line pt-3 text-xs text-subtle">
        <CircleAlert className="size-3.5" />
        Contenu généré par IA à partir des seules données de la fiche : relisez et vérifiez avant usage.
        {meta?.model ? ` Modèle : ${meta.model}.` : ""}
        {meta?.createdAt ? ` ${formatDateTime(meta.createdAt)}.` : ""}
      </p>
    </div>
  );
}

function Section({ icon, title, hint, children }: { icon: React.ReactNode; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-2">
      <div className="flex items-center gap-1.5 [&_svg]:size-4">
        {icon}
        <h4 className="text-[13px] font-semibold text-fg">{title}</h4>
        {hint ? <span className="text-xs text-subtle">— {hint}</span> : null}
      </div>
      {children}
    </section>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="text-xs text-subtle">{children}</p>;
}
