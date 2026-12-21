import { cn } from "@/lib/cn";

/**
 * Logo officiel MWN BARBER.
 *
 * Fichier d'origine : public/brand/logo-original.png (conservé tel qu'il a été fourni).
 * Fichier affiché  : public/brand/logo.webp — même image, seulement recadrée de sa marge blanche
 * et redimensionnée. Aucune retouche des lettres, des couleurs ou des proportions.
 *
 * Le logo est dessiné sur fond blanc (lettres noires, bandes blanches du poteau) : il est donc
 * présenté sur sa propre plaque blanche, jamais détouré ni inversé sur le fond noir de l'interface.
 */
const LOGO = process.env.NEXT_PUBLIC_BRAND_LOGO || "";

export function Logo({ size = 96, className, priority }: { size?: number; className?: string; priority?: boolean }) {
  if (!LOGO) {
    // Repli tant que le fichier n'est pas présent : le nom composé en texte (pas une imitation du logo).
    return (
      <span className={cn("inline-flex items-center font-bold uppercase leading-none text-fg", className)} style={{ fontSize: size * 0.2, fontStretch: "75%", letterSpacing: "0.1em" }}>
        MWN BARBER
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={LOGO}
      alt="MWN BARBER"
      width={size}
      height={size}
      draggable={false}
      fetchPriority={priority ? "high" : undefined}
      className={cn("block size-(--logo) shrink-0 select-none bg-white", size >= 64 ? "rounded-md" : "rounded-sm", className)}
      style={{ "--logo": `${size}px` } as React.CSSProperties}
    />
  );
}
