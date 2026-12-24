import { cn } from "@/lib/cn";

/**
 * Trait d'orbite : signature graphique tirée du mouvement circulaire du logo.
 * Utilisé avec parcimonie (soulignement de mots clés, compositions).
 */
export function OrbitUnderline({ className, delay = 700 }: { className?: string; delay?: number }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 420 48"
      preserveAspectRatio="none"
      className={cn("orbit-draw pointer-events-none absolute", className)}
      style={{ ["--od" as string]: `${delay}ms` }}
    >
      <path
        d="M6 34 C 120 48, 300 44, 414 8"
        pathLength={1}
        fill="none"
        stroke="#087BFF"
        strokeWidth="4"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
