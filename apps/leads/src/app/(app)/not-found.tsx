import { SearchX } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, EmptyState } from "@/components/ui/misc";

export default function NotFound() {
  return (
    <div className="mx-auto w-full max-w-[900px] p-4 sm:p-6">
      <Card>
        <EmptyState
          icon={<SearchX />}
          title="Élément introuvable"
          description="Cette fiche, liste ou page n'existe pas ou a été supprimée."
          action={
            <Button asChild variant="primary">
              <Link href="/dashboard">Retour au dashboard</Link>
            </Button>
          }
        />
      </Card>
    </div>
  );
}
