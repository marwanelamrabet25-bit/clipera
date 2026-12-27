import { cva } from "class-variance-authority";
export const boutonSite = cva("inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.985] focus-visible:outline-offset-4", {
  variants: {
    ton: { plein: "bg-cta text-white hover:bg-brand-hover", contour: "border border-line-2 bg-white text-ink hover:border-[#b9c0cc] hover:bg-canvas", clair: "bg-white text-navy hover:bg-brand-wash", texte: "text-ink hover:text-brand-ink" },
    taille: { petit: "h-10 px-4 text-[0.9375rem]", grand: "min-h-13 px-6 text-[1.0625rem] max-sm:w-full max-[23rem]:whitespace-normal max-[23rem]:px-3 max-[23rem]:py-2 max-[23rem]:text-center max-[23rem]:text-base max-[23rem]:leading-5" },
  },
  defaultVariants: { ton: "plein", taille: "grand" },
});
