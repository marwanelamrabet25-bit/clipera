"use client";
import { Tabs } from "radix-ui";
import { useState } from "react";
import { accueil } from "@/content/accueil";
/** Au survol d'un onglet, son image commence à arriver : elle est prête au moment du clic. */
const prechauffer = (e: React.SyntheticEvent<HTMLElement>) => { const id = e.currentTarget.getAttribute("aria-controls"); if (id) document.getElementById(id)?.querySelectorAll("img").forEach((i) => { i.loading = "eager"; }); };
/** Trois recherches réelles : le visiteur choisit ce qu'il tape, le logiciel montre ce qu'il trouve. */
export function Recherches({ titre, texte, images }: { titre: string; texte: string; images: React.ReactNode[] }) {
  const { exemples } = accueil.changement.retrouver;
  return (
    <Tabs.Root defaultValue={exemples[0].id} orientation="vertical" className="grid overflow-hidden rounded-2xl bg-white ring-1 ring-line lg:grid-cols-12">
      <div className="px-5 pb-7 pt-7 sm:p-10 lg:col-span-5 lg:pr-0"><h3 className="text-h3 font-semibold text-navy">{titre}</h3><p className="mt-2.5 text-corps text-ink-2">{texte}</p>
        <Tabs.List aria-label="Essayez une recherche" className="mt-6 grid border-t border-line lg:mt-8">{exemples.map((x) => <Tabs.Trigger key={x.id} value={x.id} onPointerEnter={prechauffer} onFocus={prechauffer} className="group flex min-h-13 items-center justify-between gap-4 border-b border-line py-2.5 text-left text-corps focus-visible:outline-offset-[-2px]"><span className="shrink-0 text-ink-2 transition-colors group-hover:text-navy group-data-[state=active]:text-navy">{x.type}</span><span className="rounded-md px-2.5 py-1 font-medium text-navy transition-colors group-hover:bg-sunken group-data-[state=active]:bg-brand-wash group-data-[state=active]:text-brand-ink">{x.saisie}</span></Tabs.Trigger>)}</Tabs.List>
      </div>
      <div className="min-h-[24.5rem] border-line bg-canvas px-4 py-6 max-lg:border-t sm:p-10 lg:col-span-7 lg:min-h-[29.5rem] lg:border-l">{exemples.map((x, i) => <Tabs.Content key={x.id} value={x.id} forceMount tabIndex={-1} className="mx-auto max-w-[36rem] overflow-hidden rounded-xl bg-white shadow-[0_1px_2px_rgb(16_24_40/0.06),0_20px_40px_-16px_rgb(16_24_40/0.2)] ring-1 ring-navy/8 data-[state=inactive]:hidden">{images[i]}</Tabs.Content>)}</div>
    </Tabs.Root>
  );
}
/** Les six écrans. Chaque image n'est téléchargée que lorsqu'on ouvre son onglet. */
export function Ecrans({ images, premier }: { images: React.ReactNode[]; premier?: string }) {
  const { ecrans } = accueil.demonstration; const [actif, setActif] = useState<string>(ecrans.find((x) => x.nom === premier)?.nom ?? ecrans[0].nom); const e = ecrans.find((x) => x.nom === actif)!;
  return (
    <Tabs.Root value={actif} onValueChange={setActif}>
      <Tabs.List aria-label="Écrans du logiciel" className="no-scrollbar -mx-5 flex gap-1 overflow-x-auto px-5 lg:mx-0 lg:px-0">{ecrans.map((x) => <Tabs.Trigger key={x.nom} value={x.nom} onPointerEnter={prechauffer} onFocus={prechauffer} onClick={(ev) => ev.currentTarget.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" })} className="h-11 shrink-0 rounded-lg px-4 text-[0.9375rem] font-medium text-white/70 transition-colors hover:text-white focus-visible:outline-white data-[state=active]:bg-white data-[state=active]:text-navy">{x.titre}</Tabs.Trigger>)}</Tabs.List>
      <p className="mb-6 mt-4 min-h-6 text-corps text-white/75 max-sm:min-h-13" aria-live="polite">{e.texte}</p>
      {ecrans.map((x, i) => <Tabs.Content key={x.nom} value={x.nom} forceMount hidden={x.nom !== actif} className="mx-auto aspect-[390/844] w-[min(19rem,100%)] overflow-hidden rounded-[1.75rem] bg-canvas ring-1 ring-white/15 focus-visible:outline-white md:aspect-[1440/900] md:w-full md:rounded-xl">{images[i]}</Tabs.Content>)}
    </Tabs.Root>
  );
}
