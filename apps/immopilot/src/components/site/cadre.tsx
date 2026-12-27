import { cn } from "@/lib/utils";
/** Largeur commune à toutes les sections du site. */
export const Cadre = ({ className, ...p }: React.ComponentProps<"div">) => <div className={cn("mx-auto w-full max-w-[77.5rem] px-5 lg:px-10", className)} {...p} />;
/** Titre de section et son texte. Sur grand écran, ils se répondent sur la même ligne. */
export function Titre({ titre, texte, cote, clair, className }: { titre: string; texte?: string; cote?: boolean; clair?: boolean; className?: string }) {
  return (
    <div className={cn(cote ? "grid gap-x-12 gap-y-5 lg:grid-cols-12 lg:items-end" : "max-w-[44rem]", className)}>
      <h2 className={cn("text-h2 font-semibold", clair ? "text-white" : "text-navy", cote && "lg:col-span-6")}>{titre}</h2>
      {texte && <p className={cn("text-chapo", clair ? "text-white/75" : "text-ink-2", cote ? "lg:col-span-6 xl:col-span-5 xl:col-start-8" : "mt-5")}>{texte}</p>}
    </div>
  );
}
/** Un fragment d'écran à sa taille réelle, posé sur un fond clair. */
export const Fragment = ({ className, ...p }: React.ComponentProps<"div">) => <div className={cn("overflow-hidden rounded-xl border border-line-2/70 bg-white shadow-[0_1px_2px_rgb(16_24_40/0.05),0_16px_32px_-16px_rgb(16_24_40/0.14)]", className)} {...p} />;
/** Un téléphone : un bord sombre, rien de plus. */
export const Telephone = ({ className, ...p }: React.ComponentProps<"div">) => <div className={cn("overflow-hidden rounded-[2.25rem] border-[6px] border-navy bg-navy shadow-[0_24px_48px_-20px_rgb(16_24_40/0.4)]", className)} {...p} />;
