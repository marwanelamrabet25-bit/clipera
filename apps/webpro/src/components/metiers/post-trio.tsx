"use client";

import type { Metier, PostFormat } from "@/content/metiers";
import { useProject } from "@/lib/project-store";
import { useMetier } from "@/lib/use-metier";
import { cn } from "@/lib/cn";
import { CameraGrid } from "./photo-slot";
import { MetierSelect } from "./metier-select";

const idea = (m: Metier, f: PostFormat) => m.posts.find((p) => p.format === f)!;

/* Chaque cadre garde les proportions de son format, mais s’allonge si le texte en a besoin (espacement ou taille agrandis). */
/** Titre dimensionné sur la largeur du cadre, pour rester lisible du téléphone au grand écran. */
const titleCls = "block text-[clamp(1.02rem,9.4cqw,1.7rem)] leading-[1.08] font-bold tracking-[-0.035em] @max-[8rem]:text-[0.92rem]";
const noteCls = "mt-[0.5em] hidden text-[0.9rem] leading-snug @min-[13rem]:block";
const metaCls = "flex justify-between gap-2 text-[0.8rem] leading-none font-semibold";

/**
 * Trois idées de contenus pour le métier choisi, chacune dans les vraies proportions de son format :
 * vidéo verticale (9:16), publication (4:5), visuel d'annonce (1:1).
 */
export function PostTrio({ className }: { className?: string }) {
  const metier = useMetier();
  const chosen = useProject().metier;
  const reel = idea(metier, "Reel");
  const post = idea(metier, "Publication");
  const visual = idea(metier, "Visuel");
  return (
    <figure className={className} data-live={chosen ? "" : undefined}>
      <div className="grid grid-cols-[1.31fr_1fr] gap-3 sm:grid-cols-[0.9fr_1fr_1fr] sm:items-end sm:gap-4">
        <div className="@container row-span-2 sm:row-span-1">
          <div className="relative flex aspect-[9/16] flex-col justify-between overflow-clip rounded-[6px] bg-night p-[1.1rem] text-paper ring-1 ring-line">
            <CameraGrid main focus />
            <div className="relative">
              <span aria-hidden className="mb-3 grid grid-cols-4 gap-1">
                <span className="h-[3px] bg-paper" />
                <span className="h-[3px] bg-paper/30" />
                <span className="h-[3px] bg-paper/30" />
                <span className="h-[3px] bg-paper/30" />
              </span>
              <p className={metaCls}>
                <span>Reel</span>
                <span className="text-mist">9:16</span>
              </p>
            </div>
            <p key={reel.t} className="swap relative -mx-[1.1rem] -mb-[1.1rem] bg-night px-[1.1rem] pt-3 pb-[1.1rem]">
              <span className={titleCls}>{reel.t}</span>
              <span className={cn(noteCls, "text-mist")}>{reel.d}</span>
            </p>
          </div>
        </div>

        <div className="@container">
          <div className="flex aspect-[4/5] flex-col overflow-clip rounded-[6px] bg-paper text-ink">
            <div className="relative min-h-0 flex-1 bg-[#dce3ed] p-[0.9rem]">
              <CameraGrid />
              <p className={cn(metaCls, "relative")}>
                <span>Publication</span>
                <span className="text-ink/65 @max-[8rem]:hidden">4:5</span>
              </p>
            </div>
            <p key={post.t} className="swap p-[0.9rem]">
              <span className={titleCls}>{post.t}</span>
              <span className={cn(noteCls, "text-ink/70")}>{post.d}</span>
            </p>
          </div>
        </div>

        <div className="@container">
          <div className="flex aspect-square flex-col justify-between overflow-clip rounded-[6px] bg-electric p-[0.9rem] text-ink">
            <p className={metaCls}>
              <span>Visuel</span>
              <span className="@max-[8rem]:hidden">1:1</span>
            </p>
            <p key={visual.t} className="swap">
              <span className={titleCls}>{visual.t}</span>
              <span className={noteCls}>{visual.d}</span>
            </p>
          </div>
        </div>
      </div>
      <figcaption className="mt-6 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-mist">
        <span>Trois idées de contenus pour l’activité</span>
        <MetierSelect />
      </figcaption>
    </figure>
  );
}
