"use client";
import { CloudAlert } from "lucide-react";
import { EmptyState } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return <EmptyState icon={CloudAlert} title="Cette page n’a pas pu s’afficher" className="min-h-[60vh]" action={<Button variant="primary" onClick={reset}>Réessayer</Button>}>Vos données ne sont pas touchées. Vérifiez votre connexion, puis réessayez.</EmptyState>;
}
