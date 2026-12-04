import Image from "next/image";
import type { CSSProperties } from "react";
import { cn } from "@/lib/cn";

/** Fenêtre de navigateur minimale (sans marque de navigateur) pour présenter un site. */
export function BrowserFrame({
  src,
  alt,
  label,
  className,
  sizes = "(min-width: 1024px) 50vw, 100vw",
  preload,
  scrollOnHover,
  quality = 75,
}: {
  src: string;
  alt: string;
  label?: string;
  className?: string;
  sizes?: string;
  preload?: boolean;
  /** Si renseigné (dimensions réelles de la capture pleine page) : la page défile au survol, animée en transform. */
  scrollOnHover?: { width: number; height: number };
  quality?: 75 | 90;
}) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-[10px] border border-line-strong bg-ink-2 shadow-[0_50px_120px_-40px_rgba(0,0,0,0.9)]",
        className,
      )}
    >
      <div className="flex h-7 items-center gap-1.5 border-b border-line px-3 sm:h-8">
        <span className="size-2 rounded-full bg-paper/15" />
        <span className="size-2 rounded-full bg-paper/15" />
        <span className="size-2 rounded-full bg-paper/15" />
        {label && (
          <span className="mx-auto block h-[1.15rem] max-w-[70%] min-w-0 truncate rounded-[3px] bg-paper/[0.05] px-3 text-center font-mono text-[0.75rem] leading-[1.15rem] text-mist sm:h-5 sm:leading-5">
            {label}
          </span>
        )}
        {label && <span className="w-[2.625rem]" aria-hidden />}
      </div>
      {scrollOnHover ? (
        <div
          className="scrollshot relative aspect-[16/10] overflow-hidden"
          // Décalage final = hauteur de la capture moins la hauteur visible, en % de la capture.
          style={
            {
              "--shift": `${(-(1 - (10 / 16) * (scrollOnHover.width / scrollOnHover.height)) * 100).toFixed(2)}%`,
            } as CSSProperties
          }
        >
          <Image
            src={src}
            alt={alt}
            width={scrollOnHover.width}
            height={scrollOnHover.height}
            sizes={sizes}
            preload={preload}
            fetchPriority={preload ? "high" : undefined}
            quality={quality}
            className="absolute inset-x-0 top-0 h-auto w-full"
          />
        </div>
      ) : (
        <div className="relative aspect-[16/10] overflow-hidden">
          <Image
            src={src}
            alt={alt}
            fill
            sizes={sizes}
            preload={preload}
            fetchPriority={preload ? "high" : undefined}
            quality={quality}
            className="object-cover object-top"
          />
        </div>
      )}
    </div>
  );
}

/** Téléphone stylisé (cadre neutre). */
export function PhoneFrame({
  src,
  alt,
  className,
  sizes = "240px",
  preload,
}: {
  src: string;
  alt: string;
  className?: string;
  sizes?: string;
  preload?: boolean;
}) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-[2.1rem] border-[5px] border-[#1b2230] bg-black shadow-[0_50px_100px_-30px_rgba(0,0,0,0.95)] ring-1 ring-paper/10",
        className,
      )}
    >
      <div className="relative aspect-[390/844] overflow-hidden rounded-[1.75rem]">
        <Image src={src} alt={alt} fill sizes={sizes} preload={preload} className="object-cover object-top" />
        <span aria-hidden className="absolute top-2 left-1/2 h-[0.9rem] w-[30%] -translate-x-1/2 rounded-full bg-black" />
      </div>
    </div>
  );
}
