"use client";

import { RotateCcw, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, EmptyState } from "@/components/ui/misc";

/** Erreur inattendue dans une page : message clair, aucune donnée technique exposée. */
export default function AppError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto w-full max-w-[900px] p-4 sm:p-6">
      <Card>
        <EmptyState
          icon={<TriangleAlert />}
          title="Cette page n'a pas pu être affichée"
          description="Une erreur inattendue s'est produite. Vos données ne sont pas affectées. Réessayez ; si le problème persiste, vérifiez l'état des intégrations dans les paramètres."
          action={
            <Button variant="primary" onClick={reset}>
              <RotateCcw />
              Réessayer
            </Button>
          }
        />
      </Card>
    </div>
  );
}
