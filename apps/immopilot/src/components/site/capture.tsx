import captures from "@/content/captures.json";
import { cn } from "@/lib/utils";
export type NomCapture = keyof typeof captures;
const lien = (n: NomCapture, x: number, ext: string) => `/captures/${n}-${captures[n].hash}-${x}.${ext}`;
const jeu = (n: NomCapture) => captures[n].sizes.map((x) => `${lien(n, x, "avif")} ${x}w`).join(", ");
/** Capture du logiciel, en AVIF avec repli WebP. `mobile` remplace l'image sous 768 px : sur un téléphone, on montre l'écran du téléphone. */
export function Capture({ nom, mobile, alt, sizes, sizesMobile = "calc(100vw - 2.5rem)", prioritaire, className }: { nom: NomCapture; mobile?: NomCapture; alt: string; sizes: string; sizesMobile?: string; prioritaire?: boolean; className?: string }) {
  const c = captures[nom], m = mobile && captures[mobile];
  return (
    <picture className="contents">
      {m && <source media="(max-width: 767px)" type="image/avif" srcSet={jeu(mobile)} sizes={sizesMobile} width={m.w} height={m.h} />}
      {m && <source media="(max-width: 767px)" type="image/webp" srcSet={lien(mobile, m.webp, "webp")} width={m.w} height={m.h} />}
      <source type="image/avif" srcSet={jeu(nom)} sizes={sizes} width={c.w} height={c.h} />
      <img src={lien(nom, c.webp, "webp")} width={c.w} height={c.h} alt={alt} loading={prioritaire ? "eager" : "lazy"} fetchPriority={prioritaire ? "high" : undefined} decoding={prioritaire ? "sync" : "async"} className={cn("block h-auto w-full", className)} />
    </picture>
  );
}
