import Image, { type StaticImageData } from "next/image";
import type { CSSProperties } from "react";
import { ArrowUpRight } from "lucide-react";
import { demos, type Demo } from "@/content/demos";
import { Group } from "@/components/ui/typo";
import { cn } from "@/lib/cn";
import chaudeau from "@/assets/demos/chaudeau.webp";
import maisonEleane from "@/assets/demos/maison-eleane.webp";
import atelierNoir from "@/assets/demos/atelier-noir.webp";

const phone = { ratio: "aspect-[390/440]", sizes: "(min-width: 92rem) 322px, (min-width: 48rem) 23vw, 44vw", alt: "sur téléphone" };

const items: { demo: Demo; image: StaticImageData; ratio: string; sizes: string; alt: string; wide?: boolean }[] = [
  {
    demo: demos.chaudeau,
    image: chaudeau,
    wide: true,
    ratio: "aspect-[1280/695]",
    sizes: "(min-width: 92rem) 668px, (min-width: 48rem) 47vw, 92vw",
    alt: "sur ordinateur",
  },
  { demo: demos.maisonEleane, image: maisonEleane, ...phone },
  { demo: demos.atelierNoir, image: atelierNoir, ...phone },
];

/** Titre de la rangée, le même sur l'accueil et sur la page Création de sites. */
export function DemoTitle() {
  return (
    <>
      Trois sites <Group>de démonstration,</Group> <Group>à ouvrir et à essayer.</Group>
    </>
  );
}

/**
 * Les trois démonstrations sur une seule rangée : un site vu sur ordinateur, deux vus sur téléphone, à la même hauteur.
 * La hauteur est calculée sur la largeur de la rangée (quatre colonnes, trois gouttières de 1,5 rem).
 */
export function DemoStrip({ className }: { className?: string }) {
  return (
    <div className={cn("@container", className)}>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-9 md:grid-cols-4 md:gap-x-6">
        {items.map(({ demo, image, ratio, sizes, alt, wide }, i) => (
          <li key={demo.url} data-reveal style={{ "--d": i * 70 } as CSSProperties} className={cn(wide && "col-span-2")}>
            <a href={demo.url} target="_blank" rel="noopener" className="group block">
              <span
                className={cn(
                  "relative block overflow-clip rounded-[6px] bg-night md:aspect-auto md:h-[calc((100cqw-4.5rem)*0.28205)]",
                  ratio,
                )}
              >
                <Image
                  src={image}
                  alt={`Page d’accueil du site ${demo.nom}, ${alt}`}
                  fill
                  sizes={sizes}
                  className="object-cover object-top transition-transform duration-700 ease-out-expo group-hover:scale-[1.025]"
                />
                {/* Filet par-dessus l'image : le site noir se détache du fond noir. */}
                <span aria-hidden className="absolute inset-0 rounded-[6px] ring-1 ring-line-strong ring-inset" />
              </span>
              <span className="mt-4 block">
                <span className="flex items-start justify-between gap-3 text-[1.15rem] leading-snug font-semibold tracking-[-0.02em] text-paper lg:justify-start">
                  {demo.nom}
                  <ArrowUpRight
                    aria-hidden
                    className="mt-[0.2em] size-[1.1rem] shrink-0 text-mist transition-[translate,color] duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-electric"
                  />
                </span>
                <span className="mt-0.5 block text-[0.95rem] text-paper">{demo.secteur}</span>
                <span className="mt-1.5 block text-[0.95rem] leading-snug text-pretty text-mist">{demo.essayer}</span>
                <span className="sr-only"> Site de démonstration, s’ouvre dans un nouvel onglet.</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
