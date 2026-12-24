import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { ArrowUpRight, ArrowRight } from "lucide-react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "outline" | "light";

const base =
  "group/btn relative inline-flex items-center justify-between gap-3 sm:gap-5 rounded-[3px] text-left font-semibold tracking-[-0.01em] sm:whitespace-nowrap transition-[background-color,color,border-color,transform] duration-200 ease-out active:scale-[0.985] select-none";

const variants: Record<Variant, string> = {
  primary: "bg-electric text-ink hover:bg-glow",
  outline: "border border-line-strong text-paper hover:border-paper/60 hover:bg-paper/[0.04]",
  light: "bg-paper text-ink hover:bg-glow",
};

const sizes = {
  md: "min-h-12 py-1.5 pl-5 pr-3.5 text-[0.95rem]",
  // Sous 360 px : tout se resserre pour garder « Demander ma maquette gratuite » sur une seule ligne.
  lg: "min-h-14 py-1.5 pl-5 pr-3.5 text-[0.95rem] sm:pl-6 sm:pr-4 sm:text-base max-[22.4rem]:gap-2 max-[22.4rem]:pl-4 max-[22.4rem]:pr-3 max-[22.4rem]:text-[0.9rem]",
};

/** Le bouton principal, pour les vrais <button> (formulaires) : mêmes dimensions que les liens. */
export const primaryButton = cn(base, variants.primary, sizes.lg);

export function ButtonLink({
  href,
  children,
  variant = "primary",
  size = "lg",
  icon = "right",
  className,
  ...rest
}: {
  href: string;
  children: ReactNode;
  variant?: Variant;
  size?: keyof typeof sizes;
  icon?: "right" | "up" | "none";
  className?: string;
} & Omit<ComponentProps<typeof Link>, "href" | "className" | "children">) {
  const external = /^(https?:|mailto:|tel:)/.test(href);
  const content = (
    <>
      <span>{children}</span>
      {icon !== "none" && (
        <span aria-hidden className="relative grid size-5 place-items-center overflow-hidden">
          {icon === "up" ? (
            <ArrowUpRight
              className="size-[1.1rem] transition-transform duration-300 ease-out group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5"
              strokeWidth={2}
            />
          ) : (
            <ArrowRight
              className="size-[1.1rem] transition-transform duration-300 ease-out group-hover/btn:translate-x-1"
              strokeWidth={2}
            />
          )}
        </span>
      )}
    </>
  );
  const cls = cn(base, variants[variant], sizes[size], className);
  if (external) {
    return (
      <a href={href} className={cls}>
        {content}
      </a>
    );
  }
  return (
    <Link href={href} className={cls} {...rest}>
      {content}
    </Link>
  );
}

const linkTones = {
  dark: "font-semibold text-paper hover:text-glow",
  light: "font-semibold text-ink hover:text-deep",
  quiet: "text-mist hover:text-paper",
};

/** Lien texte avec flèche, pour les renvois internes. La flèche suit le dernier mot, même quand le lien passe à la ligne. */
export function ArrowLink({
  href,
  children,
  className,
  tone = "dark",
}: {
  href: string;
  children: string;
  className?: string;
  /** « light » : lien posé sur une section blanche ; « quiet » : lien secondaire. */
  tone?: keyof typeof linkTones;
}) {
  const cut = children.lastIndexOf(" ") + 1;
  return (
    <Link
      href={href}
      className={cn(
        "group/al inline-block text-balance underline decoration-transparent decoration-1 underline-offset-[0.3em] transition-[color,text-decoration-color] duration-200 hover:decoration-current",
        linkTones[tone],
        className,
      )}
    >
      {children.slice(0, cut)}
      <span className="whitespace-nowrap">
        {children.slice(cut)}
        <ArrowRight
          aria-hidden
          className="ml-2 inline size-4 align-[-0.15em] transition-transform duration-300 group-hover/al:translate-x-1"
        />
      </span>
    </Link>
  );
}
