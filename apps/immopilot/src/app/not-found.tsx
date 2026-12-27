import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/shell/logo";
import { boutonSite } from "@/components/site/bouton";
export const metadata: Metadata = { title: "Page introuvable" };
/** Toute adresse inconnue, avec ou sans compte. */
export default function NotFound() {
  return (
    <main className="site grid min-h-dvh place-items-center bg-white px-5 py-16"><div className="w-full max-w-md text-center"><Logo className="mb-10 justify-center" />
      <h1 className="text-[1.75rem] font-semibold leading-[1.15] tracking-[-0.03em] text-navy lg:text-[2rem]">Cette page n’existe pas</h1><p className="mt-2.5 text-corps text-ink-2">Le lien est incomplet ou n’est plus valable.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3"><Link href="/" className={boutonSite({})}>Revenir à l’accueil</Link><Link href="/tableau-de-bord" className={boutonSite({ ton: "contour" })}>Ouvrir mon espace</Link></div>
    </div></main>
  );
}
