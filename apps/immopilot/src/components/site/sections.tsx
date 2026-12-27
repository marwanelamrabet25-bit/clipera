import { ArrowRight, Check, Plus } from "lucide-react";
import type { ReactNode } from "react";
import { accueil } from "@/content/accueil";
import { AVIS } from "@/content/preuves";
import { cn } from "@/lib/utils";
import { boutonSite } from "./bouton";
import { Cadre, Fragment, Telephone, Titre } from "./cadre";
import { Capture, type NomCapture } from "./capture";
import { Ecrans, Recherches } from "./demonstration";
import { Commencer } from "./formule";
import { Croisements } from "./probleme";
import { OffreTarifs } from "./tarifs";

export type Hero = typeof accueil.hero;
export function SectionHero({ textes: h = accueil.hero }: { textes?: Hero }) {
  return (
    <section className="overflow-hidden bg-white">
      <Cadre className="relative pt-9 sm:pt-14 lg:pt-18">
        <p className="text-[0.9375rem] font-medium leading-6 text-brand-ink lg:text-corps">{h.categorie}</p>
        <h1 className="mt-3 text-h1 font-semibold text-navy lg:mt-4">{h.titre[0]}{" "}<br className="hidden lg:block" />{h.titre[1]}</h1>
        <p className="mt-5 max-w-[39rem] text-chapo text-ink-2 lg:mt-6">{h.texte}</p>
        <div className="mt-7 flex flex-col gap-3 sm:flex-row lg:mt-8"><Commencer lieu="hero">{h.bouton}</Commencer><a href="#demonstration" className={boutonSite({ ton: "contour" })}>{h.second}</a></div>
        <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-1.5 text-[0.9375rem] leading-6 text-ink-2">{h.micro.map((m) => <li key={m} className="flex items-center gap-2"><Check className="size-4 text-cta" strokeWidth={2.25} aria-hidden />{m}</li>)}</ul>
      </Cadre>
      <div className="relative mt-11 lg:mt-14">
        <div aria-hidden className="absolute inset-x-0 bottom-0 top-1/3 border-t border-line bg-canvas" />
        <Cadre className="relative">
          <figure>
            <div className="relative max-md:mx-auto max-md:h-[27rem] max-md:w-[19.5rem] max-md:max-w-full max-md:overflow-hidden">
              <div className="overflow-hidden border-navy bg-white max-md:rounded-[2.25rem] max-md:border-[6px] md:rounded-xl md:ring-1 md:ring-navy/10 md:shadow-[0_1px_2px_rgb(16_24_40/0.05),0_32px_64px_-24px_rgb(16_24_40/0.22)]"><Capture nom="tableau-de-bord" mobile="tableau-de-bord-m" alt={h.alt} prioritaire sizes="(min-width: 1240px) 1160px, 100vw" sizesMobile="300px" /></div>
              <Telephone className="absolute -bottom-6 right-8 w-52 max-lg:hidden xl:-top-[30rem] xl:bottom-auto xl:right-0 xl:w-[16.5rem]"><Capture nom="fiche-client-m" alt="Le dossier de Yanis Belkhodja sur un téléphone : la suite prévue, puis les derniers échanges." sizes="224px" /></Telephone>
            </div>
            <figcaption className="relative border-t border-line pb-6 pt-4 text-sm text-muted md:border-0 md:pb-9 lg:pt-5">{h.legende}</figcaption>
          </figure>
        </Cadre>
      </div>
    </section>
  );
}

export function SectionProbleme() {
  const p = accueil.probleme;
  return (
    <section className="border-t border-line bg-white pt-16 lg:pt-28">
      <Cadre><Titre titre={p.titre} texte={p.texte} /><div className="mt-9 lg:mt-14"><Croisements /></div><p className="mt-9 max-w-[34rem] text-chapo text-ink-2 lg:mt-12">{p.passage}</p></Cadre>
      <Cadre><span aria-hidden className="mt-8 block h-12 w-[1.5px] bg-gradient-to-b from-line-2 to-brand lg:mt-10 lg:h-20" /></Cadre>
    </section>
  );
}

const Bloc = ({ titre, texte, className }: { titre: string; texte: string; className?: string }) => <div className={className}><h3 className="text-h3 font-semibold text-navy">{titre}</h3><p className="mt-2.5 text-corps text-ink-2">{texte}</p></div>;
export function SectionChangement() {
  const c = accueil.changement;
  return (
    <section id="logiciel" className="border-t border-line bg-canvas pb-16 lg:pb-28">
      <Cadre>
        <span aria-hidden className="block h-12 w-[1.5px] bg-brand lg:h-20" />
        <Titre titre={c.titre} texte={c.texte} className="pt-6 lg:pt-8" />
        <div className="mt-9 lg:mt-14"><Recherches titre={c.retrouver.titre} texte={c.retrouver.texte} images={c.retrouver.exemples.map((x) => <Capture key={x.id} nom={x.id as NomCapture} mobile={`${x.id}-m` as NomCapture} alt={x.alt} sizes="576px" />)} /></div>
        <div className="mt-4 grid gap-4 lg:mt-5 lg:grid-cols-2 lg:gap-5">
          <div className="flex flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-line">
            <Bloc titre={c.organiser.titre} texte={c.organiser.texte} className="px-5 pb-7 pt-7 sm:px-10 sm:pb-8 sm:pt-10" />
            <div className="relative mt-auto h-80 overflow-hidden pl-5 sm:pl-10 lg:h-[21.5rem]"><div className="w-[42rem] overflow-hidden rounded-tl-xl border-l border-t border-line-2/70"><Capture nom="agenda-detail" alt={c.organiser.alt} sizes="673px" /></div><Fragment className="absolute inset-x-5 bottom-5 max-w-[30rem] border-warn-line sm:inset-x-10 sm:bottom-8"><Capture nom="chevauchement" mobile="chevauchement-m" alt={c.organiser.altAvis} sizes="480px" /></Fragment></div>
          </div>
          <div className="flex flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-line">
            <Bloc titre={c.suivre.titre} texte={c.suivre.texte} className="px-5 pb-7 pt-7 sm:px-10 sm:pb-8 sm:pt-10" />
            <div className="mt-auto h-80 overflow-hidden border-t border-line bg-canvas px-1 sm:px-6 lg:h-[21.5rem]"><div className="mx-auto max-w-[32rem]"><Capture nom="a-surveiller" mobile="a-surveiller-m" alt={c.suivre.alt} sizes="507px" /></div></div>
          </div>
        </div>
      </Cadre>
    </section>
  );
}

const LARGEUR: Record<string, string> = { "recherche-acheteur": "888px", bien: "808px", mandat: "808px", visite: "828px", etapes: "840px", pieces: "828px" };
export function SectionVente() {
  const v = accueil.vente;
  return (
    <section id="fonctionnalites" className="border-t border-line bg-white py-16 lg:py-28">
      <Cadre>
        <Titre titre={v.titre} texte={v.texte} />
        <div className="relative mt-10 lg:mt-16">
          <div aria-hidden className="absolute bottom-0 left-[5px] top-2 w-[1.5px] bg-line-2"><span className="fil-lu block h-full w-full bg-brand" /></div>
          <ol>
          {v.etapes.map((e) => (
            <li key={e.ecran} className="relative grid grid-cols-1 gap-y-5 pb-12 last:pb-0 lg:grid-cols-12 lg:gap-x-10 lg:pb-20">
              <span aria-hidden className="absolute left-0 top-1.5 size-3 rounded-full border-2 border-brand bg-white" />
              <div className="pl-7 lg:sticky lg:top-26 lg:col-span-4 lg:self-start lg:pl-10">
                <p className="text-[0.9375rem] font-medium leading-6 text-brand-ink">{e.moment}</p>
                <h3 className="mt-2 text-h3 font-semibold text-navy">{e.titre}</h3>
                <p className="mt-3 text-corps text-ink-2">{e.texte}</p>
                {e.detail && <p className="mt-4 border-t border-line-2 pt-4 text-[0.9375rem] leading-6 text-ink-2">{e.detail}</p>}
              </div>
              <Fragment className="relative self-start bg-canvas shadow-none lg:col-span-8"><Capture nom={e.nom as NomCapture} mobile={`${e.nom}-m` as NomCapture} alt={e.alt} sizes={`(min-width: 1024px) 740px, ${LARGEUR[e.nom]}`} /></Fragment>
            </li>
          ))}
          </ol>
        </div>
        <div className="mt-14 lg:mt-24">
          <h3 className="text-h3 font-semibold text-navy">{v.autour.titre}</h3>
          <ul className="mt-6 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-4">{v.autour.points.map((p) => <li key={p.ecran} className="border-t border-line-2 py-5"><p className="text-[0.9375rem] font-medium leading-6 text-brand-ink">{p.ecran}</p><h4 className="mt-1 text-corps font-medium text-navy">{p.titre}</h4><p className="mt-1.5 text-[0.9375rem] leading-6 text-ink-2">{p.texte}</p></li>)}</ul>
        </div>
      </Cadre>
    </section>
  );
}

/** `premier` : écran ouvert au départ. `bouton` : même texte que le premier écran. */
export function SectionDemonstration({ premier, bouton = accueil.hero.bouton }: { premier?: string; bouton?: string }) {
  const d = accueil.demonstration;
  return (
    <section id="demonstration" className="bg-navy py-16 lg:py-24">
      <Cadre>
        <Titre clair titre={d.titre} texte={d.texte} /><div className="mt-9 lg:mt-12"><Ecrans premier={premier} images={d.ecrans.map((e) => <Capture key={e.nom} nom={e.nom as NomCapture} mobile={`${e.nom}-m` as NomCapture} alt={`${e.titre}. ${e.texte}`} sizes="(min-width: 1240px) 1160px, 100vw" sizesMobile="304px" />)} /></div>
        <div className="mt-9 flex flex-col items-start gap-4 sm:flex-row sm:items-center lg:mt-12"><Commencer lieu="demonstration" ton="clair">{bouton}</Commencer><p className="text-[0.9375rem] text-white/70">{accueil.hero.micro.slice(1).join(" · ")}</p></div>
      </Cadre>
    </section>
  );
}

const Moment = ({ m, className }: { m: (typeof accueil.journee.moments)[number]; className?: string }) => <div className={className}><p className="num text-[0.9375rem] font-medium leading-6 text-brand-ink">{m.heure}</p><h3 className="mt-1 text-h3 font-semibold text-navy">{m.titre}</h3><p className="mt-2 text-corps text-ink-2">{m.texte}</p></div>;
export function SectionJournee() {
  const j = accueil.journee; const [matin, ...terrain] = j.moments;
  return (
    <section className="overflow-hidden bg-white pt-16 lg:pt-28">
      <Cadre>
        <Titre cote titre={j.titre} texte={j.texte} />
        <div className="mt-12 grid gap-x-12 gap-y-7 border-t border-line pt-8 lg:mt-14 lg:grid-cols-12 lg:pt-10"><Moment m={matin} className="lg:col-span-4" /><Fragment className="bg-canvas shadow-none lg:col-span-8 lg:ml-auto lg:max-w-[42rem]"><Capture nom="matin" mobile="matin-m" alt={matin.alt} sizes="673px" /></Fragment></div>
      </Cadre>
      <div role="region" aria-label="L’après-midi, sur le terrain" tabIndex={0} className="no-scrollbar mt-12 snap-x snap-mandatory overflow-x-auto scroll-px-5 focus-visible:outline-offset-[-2px] lg:mt-14 lg:overflow-visible">
        <Cadre className="flex w-max gap-6 lg:grid lg:w-full lg:grid-cols-3 lg:gap-10">
          {terrain.map((m) => <article key={m.nom} className="flex w-[17.5rem] shrink-0 snap-start flex-col border-t border-line pt-6 sm:w-[19rem] lg:w-auto lg:pt-8"><Moment m={m} className="pb-6 lg:pb-8" /><div className="mt-auto overflow-hidden rounded-t-[2.25rem] border-x-[6px] border-t-[6px] border-navy lg:mx-auto lg:w-[20.5rem] lg:max-w-full"><div className="aspect-[390/540] overflow-hidden bg-canvas"><Capture nom={m.nom as NomCapture} alt={m.alt} sizes="328px" /></div></div></article>)}
        </Cadre>
      </div>
    </section>
  );
}

export function SectionTarifs() {
  return <section id="tarifs" className="border-y border-line bg-canvas py-16 lg:py-28"><Cadre><Titre titre={accueil.tarifs.titre} texte={accueil.tarifs.texte} /><div className="mt-10 lg:mt-14"><OffreTarifs /></div></Cadre></section>;
}

export function SectionConfiance() {
  const c = accueil.confiance;
  return (
    <section className="bg-white pt-16 lg:pt-28">
      <Cadre className="grid gap-x-12 gap-y-8 lg:grid-cols-12"><h2 className="text-h2 font-semibold text-navy lg:col-span-5">{c.titre}</h2><dl className="lg:col-span-7">{c.points.map((p) => <div key={p.titre} className="grid gap-x-8 gap-y-1 border-t border-line-2 py-5 sm:grid-cols-[15.5rem_minmax(0,1fr)]"><dt className="text-corps font-medium text-navy">{p.titre}</dt><dd className="text-corps text-ink-2">{p.texte}</dd></div>)}</dl></Cadre>
    </section>
  );
}

/** N'existe que lorsqu'un client a donné son accord écrit : voir src/content/preuves.ts. */
export function SectionAvis() {
  if (!AVIS.length) return null;
  return <section className="bg-white pt-18 lg:pt-30"><Cadre><ul className="grid gap-10 lg:grid-cols-2">{AVIS.map((a) => <li key={a.prenomNom}><figure className="border-t border-line-2 pt-6"><blockquote className="text-chapo text-navy">« {a.texte} »</blockquote><figcaption className="mt-4 text-[0.9375rem] text-muted">{a.prenomNom}, {a.metier}, {a.ville}</figcaption></figure></li>)}</ul></Cadre></section>;
}

export const Question = ({ q, ouverte, children }: { q: string; ouverte?: boolean; children: ReactNode }) => <details open={ouverte} className="group border-t border-line-2 last:border-b"><summary className="flex list-none items-start justify-between gap-6 py-5 text-[1.125rem] font-medium leading-7 tracking-[-0.01em] text-navy transition-colors hover:text-brand-ink [&::-webkit-details-marker]:hidden">{q}<Plus className="mt-1 size-5 shrink-0 text-muted transition-transform duration-200 group-open:rotate-45" strokeWidth={1.75} aria-hidden /></summary><p className="max-w-[42rem] pb-6 text-corps text-ink-2">{children}</p></details>;
export function SectionFaq() {
  const f = accueil.faq;
  return <section id="faq" className="bg-white py-16 lg:py-28"><Cadre className="grid gap-x-12 gap-y-8 lg:grid-cols-12"><h2 className="text-h2 font-semibold text-navy lg:col-span-5 lg:self-start lg:sticky lg:top-28">{f.titre}</h2><div className="lg:col-span-7">{f.questions.map((x, i) => <Question key={x.q} q={x.q} ouverte={i === 0}>{x.r}</Question>)}</div></Cadre></section>;
}

export function SectionFinale() {
  const f = accueil.final;
  return <section className="bg-navy pt-16 text-white lg:pt-26"><Cadre><div className="border-b border-white/10 pb-16 lg:pb-26"><h2 className="max-w-[42rem] text-h2 font-semibold">{f.titre}</h2><p className="mt-5 max-w-[36rem] text-chapo text-white/75">{f.texte}</p><Commencer lieu="final" ton="clair" className={cn("mt-8")}>{f.bouton}<ArrowRight className="size-4.5" aria-hidden /></Commencer></div></Cadre></section>;
}
