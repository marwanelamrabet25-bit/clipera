import { Skeleton } from "@/components/ui/misc";

/** Squelette affiché pendant le chargement serveur d'une page de l'application. */
export default function Loading() {
  return (
    <div className="mx-auto grid w-full grid-cols-1 max-w-[1400px] gap-4 p-4 sm:p-6" aria-busy="true" aria-label="Chargement">
      <Skeleton className="h-8 w-64" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-20" />
        ))}
      </div>
      <Skeleton className="h-72 w-full" />
      <Skeleton className="h-48 w-full" />
    </div>
  );
}
