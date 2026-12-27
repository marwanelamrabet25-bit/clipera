import Link from "next/link";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { Logo } from "../shell/logo";

const ETAPES = ["Votre compte", "Votre carte"];
/** En-tête réduit : l'étape en cours, et rien qui en détourne. */
export function EnTete({ etape, droite }: { etape?: 1 | 2; droite?: React.ReactNode }) {
  return (
    <header className="border-b border-line bg-white">
      <div className="mx-auto grid h-16 max-w-[77.5rem] grid-cols-[auto_1fr] items-center gap-4 px-5 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:px-10">
        <Link href="/" aria-label="PILOT IMMO, accueil" className="w-fit rounded-md"><Logo /></Link>
        {etape ? <ol aria-label="Étapes de l’inscription" className="flex items-center gap-3 text-[0.9375rem] max-md:hidden">{ETAPES.map((l, i) => { const n = i + 1, fait = n < etape, ici = n === etape; return (
          <li key={l} aria-current={ici ? "step" : undefined} className={cn("flex items-center gap-2.5", ici ? "font-medium text-navy" : "text-muted")}>{i > 0 && <span aria-hidden className="mr-0.5 h-px w-8 bg-line-2" />}<span aria-hidden className={cn("num grid size-6 place-items-center rounded-full text-[0.8125rem] font-medium", ici ? "bg-navy text-white" : fait ? "bg-ok-wash text-ok" : "border border-line-2 bg-white text-muted")}>{fait ? <Check className="size-3.5" strokeWidth={2.5} /> : n}</span>{l}{fait && <span className="sr-only">, terminé</span>}</li>); })}</ol> : <span className="max-md:hidden" />}
        <div className="min-w-0 max-w-full justify-self-end text-right text-[0.9375rem] text-ink-2">{droite}</div>
      </div>
    </header>
  );
}
/** Deux moitiés sur grand écran : l'offre à gauche, l'action à droite. Sur téléphone, l'offre se résume et passe au-dessus. */
export function DeuxColonnes({ offre, children, titreOffre }: { offre: React.ReactNode; children: React.ReactNode; titreOffre: string }) {
  return (
    <div className="grid flex-1 grid-cols-1 max-lg:content-start lg:grid-cols-2">
      <section aria-label={titreOffre} className="border-line bg-canvas max-lg:border-b lg:border-r"><div className="mx-auto w-full max-w-[34rem] px-5 py-5 sm:py-8 lg:mr-0 lg:max-w-[38.75rem] lg:py-14 lg:pl-10 lg:pr-16">{offre}</div></section>
      <main id="contenu" className="bg-white"><div className="mx-auto w-full max-w-[34rem] px-5 pb-14 pt-7 sm:pt-10 lg:mx-0 lg:max-w-[36rem] lg:pb-16 lg:pl-16 lg:pr-10 lg:pt-14">{children}</div></main>
    </div>
  );
}
/** Page à une seule colonne : invitation, message, attente. */
export const UneColonne = ({ children }: { children: React.ReactNode }) => <main id="contenu" className="mx-auto w-full max-w-[34rem] flex-1 px-5 pb-16 pt-10 lg:pt-20">{children}</main>;
export const TitreTunnel = ({ children, sous, etape }: { children: React.ReactNode; sous?: React.ReactNode; etape?: 1 | 2 }) => <div className="mb-7">{etape && <p className="mb-1.5 text-[0.9375rem] text-muted md:hidden">Étape {etape} sur 2</p>}<h1 className="text-[1.75rem] font-semibold leading-[1.15] tracking-[-0.03em] text-navy lg:text-[2rem]">{children}</h1>{sous && <p className="mt-2.5 text-corps text-ink-2">{sous}</p>}</div>;
/** Une suite de moments, avec ce qui se passe à chacun. */
export function Lignes({ lignes }: { lignes: [React.ReactNode, React.ReactNode][] }) {
  return <dl className="text-corps">{lignes.map(([a, b], i) => <div key={i} className="grid gap-x-6 border-t border-line-2/80 py-3.5 first:border-t-0 first:pt-0 last:pb-0 sm:grid-cols-[11.5rem_minmax(0,1fr)]"><dt className="font-medium text-navy">{a}</dt><dd className="text-ink-2">{b}</dd></div>)}</dl>;
}
