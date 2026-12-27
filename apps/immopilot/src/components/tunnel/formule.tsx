"use client";
import { useState } from "react";
import { ESSAI_JOURS, FORMULES, prix, type Formule } from "@/content/offre";
import { ChoixFormule } from "../site/tarifs";
import { cn } from "@/lib/utils";
/** La formule choisie, sur une ligne. « Modifier » montre les deux choix. */
export function LigneFormule({ formule, onChange, ouvert: initial = false, essai = true, className }: { formule: Formule; onChange: (f: Formule) => void; ouvert?: boolean; essai?: boolean; className?: string }) {
  const [ouvert, setOuvert] = useState(initial); const f = FORMULES[formule];
  if (ouvert) return <div className={className}><ChoixFormule compact valeur={formule} onChange={onChange} /></div>;
  return (
    <div className={cn("flex items-center justify-between gap-1 rounded-xl border border-line-2 bg-white py-2.5 pl-4 pr-1.5 sm:gap-4", className)}>
      <p className="min-w-0 text-corps leading-6"><span className="font-medium text-navy">Abonnement {f.titre.toLowerCase()}</span><span className="block text-[0.9375rem] text-ink-2">{prix(f.centimes)} {f.parPeriode}{essai && <>, <span className="whitespace-nowrap">après {ESSAI_JOURS} jours gratuits</span></>}</span></p>
      <button type="button" onClick={() => setOuvert(true)} className="min-h-11 shrink-0 rounded-md px-3 text-[0.9375rem] font-medium text-brand-ink hover:underline">Modifier<span className="sr-only"> la formule</span></button>
    </div>
  );
}
