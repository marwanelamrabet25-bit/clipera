import { cn } from "@/lib/cn";

/**
 * Logo officiel MWN BARBER.
 * Le fichier fourni est placé dans public/brand/ (logo.svg ou logo.png) : il est alors affiché tel quel,
 * proportions d'origine conservées (seule la hauteur est fixée). Tant qu'il n'est pas fourni, le nom
 * est simplement composé dans la police de l'interface — ce n'est pas une imitation du logo.
 */
const LOGO = process.env.NEXT_PUBLIC_BRAND_LOGO || "";

export function Logo({ height = 28, className }: { height?: number; className?: string }) {
  if (LOGO) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={LOGO} alt="MWN BARBER" style={{ height, width: "auto" }} className={cn("block select-none", className)} draggable={false} />;
  }
  return (
    <span
      className={cn("inline-flex items-center font-bold uppercase leading-none text-fg select-none", className)}
      style={{ fontSize: height * 0.56, fontStretch: "75%", letterSpacing: "0.1em" }}
      aria-label="MWN BARBER"
    >
      MWN BARBER
    </span>
  );
}

/** Rappel discret des couleurs du logo (rouge, blanc, bleu). Utilisé avec parcimonie. */
export function BrandStripe({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex h-[2px] w-[18px] overflow-hidden rounded-full", className)} aria-hidden="true">
      <span className="flex-1 bg-red" />
      <span className="flex-1 bg-fg" />
      <span className="flex-1 bg-blue" />
    </span>
  );
}
