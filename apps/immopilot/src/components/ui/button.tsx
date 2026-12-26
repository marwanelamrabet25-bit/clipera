import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { Slot } from "radix-ui";
import { cn } from "@/lib/utils";

export const buttonStyles = cva(
  "inline-flex select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-md font-medium transition-[background-color,border-color,color,transform,box-shadow] duration-150 active:scale-[0.985] disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-brand text-white shadow-xs hover:bg-brand-hover",
        secondary: "border border-line-2 bg-surface text-ink shadow-xs hover:border-[#c3c9d3] hover:bg-canvas",
        ghost: "text-ink-2 hover:bg-sunken hover:text-ink",
        soft: "bg-brand-wash text-brand-ink hover:bg-[#dfeaff]",
        danger: "bg-bad-solid text-white shadow-xs hover:bg-bad",
        dangerGhost: "text-bad hover:bg-bad-wash",
      },
      size: { sm: "h-8 px-2.5 text-sm max-md:h-10", md: "h-9 px-3.5 text-base max-md:h-11", lg: "h-11 px-5 text-base", icon: "size-9 max-md:size-11", iconSm: "size-8 max-md:size-10" },
    },
    defaultVariants: { variant: "secondary", size: "md" },
  },
);
type Props = React.ComponentProps<"button"> & VariantProps<typeof buttonStyles> & { asChild?: boolean; loading?: boolean };
export function Button({ className, variant, size, asChild, loading, children, disabled, type, ...p }: Props) {
  if (asChild) return <Slot.Root className={cn(buttonStyles({ variant, size }), className)} {...p}>{children}</Slot.Root>;
  return (
    <button type={type ?? "button"} className={cn(buttonStyles({ variant, size }), className)} disabled={disabled || loading} aria-busy={loading || undefined} {...p}>
      {loading && <Loader2 className="animate-spin" aria-hidden />}{children}
    </button>
  );
}
