"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { NAV } from "@/content/accueil";
import { cn } from "@/lib/utils";
import { Logo } from "../shell/logo";
import { Commencer } from "./formule";
/** En-tête du site. Sur téléphone, le bouton d'essai n'y apparaît qu'une fois celui du premier écran dépassé. */
export function Entete() {
  const [menu, setMenu] = useState(false); const [bas, setBas] = useState(false); const [passe, setPasse] = useState(false); const bouton = useRef<HTMLButtonElement>(null);
  useEffect(() => { const f = () => { setBas(window.scrollY > 8); setPasse(window.scrollY > 560); }; f(); window.addEventListener("scroll", f, { passive: true }); return () => window.removeEventListener("scroll", f); }, []);
  useEffect(() => { if (!menu) return; const f = (e: KeyboardEvent) => { if (e.key === "Escape") { setMenu(false); bouton.current?.focus(); } }; window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f); }, [menu]);
  const ferme = () => setMenu(false);
  return (
    <header className={cn("sticky top-0 z-40 border-b bg-white/95 backdrop-blur-sm transition-colors duration-200", bas || menu ? "border-line" : "border-transparent")}>
      <div className="relative mx-auto flex h-16 max-w-[77.5rem] items-center gap-3 px-5 lg:h-18 lg:px-10">
        <Link href="/" aria-label="PILOT IMMO, accueil" onClick={ferme} className="shrink-0 whitespace-nowrap rounded-md"><Logo className={cn(passe && "max-[26rem]:[&>span]:hidden")} /></Link>
        <nav aria-label="Navigation principale" className="mx-auto hidden lg:block xl:absolute xl:left-1/2 xl:-translate-x-1/2"><ul className="flex items-center gap-1 lg:gap-2">{NAV.map((l) => <li key={l.href}><Link href={l.href} className="rounded-md px-3 py-2 text-[0.9375rem] font-medium text-ink-2 transition-colors hover:text-ink">{l.label}</Link></li>)}</ul></nav>
        <div className="flex items-center gap-1 max-lg:ml-auto lg:gap-2 xl:ml-auto">
          <Link href="/connexion" className="rounded-md px-3 py-2 text-[0.9375rem] font-medium text-ink-2 transition-colors hover:text-ink max-lg:hidden">Connexion</Link>
          <Commencer lieu="entete" taille="petit" className={cn("max-md:h-11", passe ? "max-md:animate-in max-md:fade-in" : "max-md:hidden")}>Commencer gratuitement</Commencer>
          <button ref={bouton} type="button" aria-expanded={menu} aria-controls="menu-site" aria-label={menu ? "Fermer le menu" : "Ouvrir le menu"} onClick={() => setMenu(!menu)} className="-mr-2.5 ml-1 grid size-11 place-items-center rounded-md text-ink lg:hidden">{menu ? <X className="size-5" /> : <Menu className="size-5" />}</button>
        </div>
      </div>
      <nav id="menu-site" aria-label="Menu" hidden={!menu} className="border-t border-line bg-white px-5 pb-5 pt-2 lg:hidden">
        <ul className="grid grid-cols-2 gap-x-4 md:grid-cols-5">{[...NAV, { href: "/connexion", label: "Connexion" }].map((l) => <li key={l.href}><Link href={l.href} onClick={ferme} className="flex h-12 items-center text-corps font-medium text-ink">{l.label}</Link></li>)}</ul>
        <Commencer lieu="entete" className="mt-2 md:hidden">Commencer gratuitement</Commencer>
      </nav>
    </header>
  );
}
