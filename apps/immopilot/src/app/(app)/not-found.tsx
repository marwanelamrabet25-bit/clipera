import Link from "next/link";
import { SearchX } from "lucide-react";
import { EmptyState } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
export default function NotFound() {
  return <EmptyState icon={SearchX} title="Fiche introuvable" className="min-h-[60vh]" action={<Button asChild variant="primary"><Link href="/tableau-de-bord">Retour au tableau de bord</Link></Button>}>Elle a été supprimée, ou elle appartient à un autre espace.</EmptyState>;
}
