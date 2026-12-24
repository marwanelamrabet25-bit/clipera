import { cn } from "@/lib/cn";

/** La grille de cadrage de l'appareil photo : ici viendra une vraie photo du visiteur. */
export function CameraGrid({ main, focus }: { main?: boolean; focus?: boolean }) {
  return (
    <>
      <svg viewBox="0 0 90 90" preserveAspectRatio="none" className="absolute inset-0 size-full">
        <path
          d="M30 0V90M60 0V90M0 30H90M0 60H90"
          fill="none"
          stroke="currentColor"
          strokeOpacity={main ? 0.2 : 0.14}
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {focus && <span className="absolute top-1/3 left-2/3 size-[2.6em] -translate-x-1/2 -translate-y-1/2 border border-glow" />}
    </>
  );
}

/** Emplacement d'une photo, avec ce qu'il faudra montrer. */
export function PhotoSlot({ label, main, className }: { label: string; main?: boolean; className?: string }) {
  return (
    <span className={cn("relative block overflow-hidden", main ? "bg-night text-paper" : "bg-[#dce3ed] text-ink", className)}>
      <CameraGrid main={main} focus={main} />
      <span className="absolute bottom-0 left-0 bg-paper pt-[0.5em] pr-[0.9em] text-[0.92em] leading-none font-semibold text-ink">
        <span key={label} className="swap block">
          {label}
        </span>
      </span>
    </span>
  );
}
