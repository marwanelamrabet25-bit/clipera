import Image from "next/image";
import { brand, founder, founderIsComplete } from "@/config/site";
import { cn } from "@/lib/cn";

/**
 * « Qui est derrière WEBPRO AGENCY » : la personne, sa photo, son parcours.
 * Ne s'affiche que lorsque `founder` (src/config/site.ts) est renseigné : rien n'est inventé.
 */
export function FounderBlock({ className }: { className?: string }) {
  if (!founderIsComplete() || !founder.photo) return null;
  const { name, role, photo, bio } = founder;
  return (
    <figure data-reveal className={cn("grid items-start gap-6 border-t border-line pt-8 sm:grid-cols-[8.5rem_1fr]", className)}>
      <Image
        src={photo.src}
        width={photo.width}
        height={photo.height}
        alt={photo.alt}
        sizes="136px"
        className="aspect-square w-[8.5rem] rounded-[4px] object-cover ring-1 ring-paper/10"
      />
      <figcaption>
        <p className="text-sm font-semibold text-mist">Qui est derrière {brand.name}</p>
        <p className="mt-3 text-[1.4rem] leading-tight font-bold tracking-[-0.03em] text-paper">{name}</p>
        {role && <p className="mt-1 text-sm text-mist">{role}</p>}
        <div className="mt-4 measure-56 space-y-3 text-mist">
          {bio.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
      </figcaption>
    </figure>
  );
}
