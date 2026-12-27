import Link from "next/link";
import { SOCIETE } from "@/content/societe";
import { Mark } from "../shell/logo";
const COLONNES = [
  { titre: "Le logiciel", liens: [["Présentation", "/#logiciel"], ["Fonctionnalités", "/#fonctionnalites"], ["Démonstration", "/#demonstration"], ["Tarifs", "/#tarifs"]] },
  { titre: "Aide", liens: [["Questions fréquentes", "/#faq"], ["Blog", "/blog"], ["Connexion", "/connexion"], ["Résilier mon abonnement", "/parametres?section=abonnement"]] },
  { titre: "Informations", liens: [["Mentions légales", "/mentions-legales"], ["Conditions générales", "/conditions"], ["Confidentialité", "/confidentialite"]] },
];
export function Pied() {
  return (
    <footer className="bg-navy text-white">
      <div className="mx-auto grid max-w-[77.5rem] grid-cols-2 gap-x-8 gap-y-9 px-5 pb-10 pt-14 sm:grid-cols-3 lg:grid-cols-[1.6fr_1fr_1fr_1fr] lg:px-10 lg:pt-16">
        <div className="col-span-2 sm:col-span-3 lg:col-span-1"><span className="flex items-center gap-2.5"><Mark className="ring-1 ring-white/15 rounded-lg" /><span className="font-semibold tracking-[0.02em]">PILOT IMMO</span></span><p className="mt-4 max-w-64 text-[0.9375rem] leading-6 text-white/70">Toute votre activité immobilière. Un seul espace.</p>{SOCIETE.contactEmail && <a href={`mailto:${SOCIETE.contactEmail}`} className="mt-4 inline-block text-[0.9375rem] text-white underline decoration-white/30 underline-offset-4 hover:decoration-white">{SOCIETE.contactEmail}</a>}</div>
        {COLONNES.map((c) => <nav key={c.titre} aria-label={c.titre}><h2 className="text-[0.9375rem] font-medium">{c.titre}</h2><ul className="mt-2">{c.liens.map(([l, h]) => <li key={h}><Link href={h} prefetch={false} className="inline-flex min-h-10 items-center text-[0.9375rem] text-white/70 transition-colors hover:text-white">{l}</Link></li>)}</ul></nav>)}
      </div>
      <div className="mx-auto max-w-[77.5rem] px-5 pb-10 lg:px-10"><p className="border-t border-white/10 pt-6 text-sm text-white/60">© {new Date().getFullYear()} PILOT IMMO. Aucun cookie publicitaire ni traceur tiers sur ce site.</p></div>
    </footer>
  );
}
