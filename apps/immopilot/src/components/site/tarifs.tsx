"use client";
import { useEffect, useId, useRef } from "react";
import { Check } from "lucide-react";
import { accueil } from "@/content/accueil";
import { FORMULES, OFFRE, montant, prix, type Formule } from "@/content/offre";
import { mesurer } from "@/lib/mesure/client";
import { cn } from "@/lib/utils";
import { Commencer, useFormule } from "./formule";
const T = accueil.tarifs;
/** Le choix entre les deux façons de payer. Même composant dans les tarifs et à l'inscription. */
export function ChoixFormule({ valeur, onChange, compact }: { valeur: Formule; onChange: (f: Formule) => void; compact?: boolean }) {
  const nom = useId();
  return (
    <div role="radiogroup" aria-label="Choisissez votre formule" className="@container grid grid-cols-1 gap-3">
      {(["annuel", "mensuel"] as const).map((f) => { const x = FORMULES[f], on = valeur === f; return (
        <label key={f} className={cn("relative grid cursor-pointer grid-cols-[1.25rem_minmax(0,1fr)] gap-x-3.5 rounded-xl border bg-white transition-[border-color,box-shadow]", compact ? "p-4" : "p-5", on ? "border-cta shadow-[inset_0_0_0_1px_var(--color-cta)]" : "border-line-2 hover:border-[#b9c0cc]")}>
          <input type="radio" name={nom} value={f} checked={on} onChange={() => { onChange(f); mesurer(f === "annuel" ? "formule_annuelle" : "formule_mensuelle", { formule: f }); }} className="peer sr-only" />
          <span aria-hidden className={cn("mt-1 grid size-5 place-items-center rounded-full border-[1.5px] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand", on ? "border-cta bg-cta" : "border-[#98a2b3] bg-white")}><span className={cn("size-2 rounded-full bg-white", !on && "hidden")} /></span>
          <span className="min-w-0">
            <span className="flex flex-wrap items-baseline justify-between gap-x-4"><span className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-corps font-medium text-navy">{x.titre}{f === "annuel" && <span className="rounded-md bg-ok-wash px-2 py-0.5 text-sm font-medium text-ok">{T.annuel.etiquette}</span>}</span><span className="whitespace-nowrap text-navy @max-[29rem]:mt-1 @max-[29rem]:basis-full"><span className={cn("num font-semibold tracking-[-0.03em]", compact ? "text-[1.375rem]" : "text-[1.625rem]")}>{prix(x.centimes)}</span> <span className="text-[0.9375rem] text-muted">{x.parPeriode}</span></span></span>
            <span className="mt-1 block text-[0.9375rem] leading-6 text-ink-2">{T[f].texte}</span>
          </span>
        </label>); })}
    </div>
  );
}
export function OffreTarifs() {
  const { formule, choisir } = useFormule(); const f = formule ?? "annuel"; const boite = useRef<HTMLDivElement>(null);
  useEffect(() => { const e = boite.current; if (!e) return; const o = new IntersectionObserver(([x]) => { if (x.isIntersecting) { mesurer("tarifs_vus"); o.disconnect(); } }, { threshold: 0.4 }); o.observe(e); return () => o.disconnect(); }, []);
  const jours = Object.values(T.deroule.jours).map(([a, b]) => [a, b.replace("{montant}", prix(FORMULES[f].centimes)).replace("{frequence}", f === "annuel" ? "une fois par an" : "chaque mois")]);
  return (
    <div className="grid grid-cols-1 gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-start">
      <div ref={boite} className="min-w-0 rounded-2xl border border-line bg-white p-5 shadow-[0_1px_2px_rgb(16_24_40/0.04),0_24px_48px_-24px_rgb(16_24_40/0.12)] sm:p-8">
        <h3 className="mb-5 text-h3 font-semibold text-navy">{OFFRE}</h3>
        <ChoixFormule valeur={f} onChange={choisir} />
        <Commencer lieu="tarifs" formule={f} className="mt-5 w-full">{T.bouton}</Commencer>
        <p className="mt-3.5 text-[0.9375rem] leading-6 text-muted">{T.micro}</p>
        <div className="mt-6 border-t border-line pt-6"><p className="mb-3 text-[0.9375rem] font-medium text-navy">{T.compris.titre}</p><ul className="grid grid-flow-col grid-cols-2 grid-rows-5 gap-x-4 gap-y-2">{T.compris.liste.map((c) => <li key={c} className="flex items-center gap-2.5 text-[0.9375rem] text-ink-2"><Check className="size-4 shrink-0 text-cta" strokeWidth={2.25} aria-hidden />{c}</li>)}</ul></div>
      </div>
      <div>
        <h3 className="mb-6 text-h3 font-semibold text-navy">{T.deroule.titre}</h3>
        <ol className="relative" aria-live="polite">{jours.map(([a, b], i) => <li key={a} className="relative grid grid-cols-[1.25rem_minmax(0,1fr)] gap-x-4 pb-7 last:pb-0">{i < jours.length - 1 && <span aria-hidden className="absolute left-[calc(0.625rem-0.75px)] top-3 h-full w-[1.5px] bg-line-2" />}<span aria-hidden className={cn("relative mt-1.5 size-3 justify-self-center rounded-full border-[1.5px]", i === 0 ? "border-cta bg-cta" : "border-[#98a2b3] bg-canvas")} /><span><span className="block text-corps font-medium text-navy">{a}</span><span className="block text-corps text-ink-2">{b}</span></span></li>)}</ol>
      </div>
      <span className="sr-only" aria-live="polite">Formule choisie : {montant(f)}</span>
    </div>
  );
}
