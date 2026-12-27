"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Lock, TriangleAlert } from "lucide-react";
import { jour, jourCourt } from "@/lib/dates";
import { useApp } from "../app-context";
import { Button } from "../ui/button";

const RUBRIQUE = "/parametres?section=abonnement";
/** Visible seulement quand il y a quelque chose à savoir : paiement refusé, espace terminé ou pas encore ouvert. */
export function BandeauAbonnement() {
  const { acces: a, caps } = useApp(); const chef = caps.proprietaire; const chemin = usePathname(), rubrique = useSearchParams().get("section");
  if (chef && chemin === "/parametres" && rubrique === "abonnement") return null; // la rubrique dit déjà la même chose, avec les boutons
  if (a.ouvert && (a.etat !== "impaye" || !chef)) return null;
  const [texte, action, vers] = a.ouvert ? ["Votre dernier paiement a été refusé. L’accès reste ouvert pendant les nouvelles tentatives.", "Régler", RUBRIQUE]
    : a.etat === "jamais" ? ["Cet espace n’est pas encore ouvert.", "Activer l’essai gratuit", "/abonnement"]
    : a.etat === "termine" ? [`Espace en lecture seule : l’abonnement s’est terminé le ${jour(a.fin)}. Vos données restent consultables et exportables.`, "Reprendre l’abonnement", "/abonnement"]
    : a.etat === "impaye" ? ["Espace en lecture seule : le paiement n’a pas abouti. Vos données restent consultables et exportables.", "Régler", RUBRIQUE]
    : ["Votre abonnement n’a pas pu être vérifié. L’espace est en lecture seule en attendant.", "Voir l’abonnement", RUBRIQUE];
  const I = a.ouvert ? TriangleAlert : Lock;
  return <div role="status" className="no-print flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-warn-line bg-warn-wash px-4 py-2.5 md:px-6 lg:px-8"><p className="flex min-w-0 flex-1 basis-72 gap-2.5 text-warn"><I className="mt-0.5 size-4 shrink-0" aria-hidden /><span>{texte}{!chef && " Le propriétaire de l’espace peut le rouvrir."}</span></p>{chef && <Button asChild size="sm"><a href={vers}>{action}</a></Button>}</div>;
}
/** Pour le propriétaire, pendant l'essai : la date reste sous les yeux, sans compte à rebours ni alerte. */
export function LienEssai({ onClick }: { onClick?: () => void }) {
  const { acces: a, caps } = useApp(); if (a.etat !== "essai" || !caps.proprietaire) return null;
  return <Link href={RUBRIQUE} onClick={onClick} className="mb-1.5 block rounded-md px-2.5 py-1.5 text-sm text-muted transition-colors hover:bg-[#eceff4] max-md:border max-md:px-3 max-md:py-2.5"><span className="block font-medium text-ink">Essai gratuit</span>{a.arret ? "S’arrête" : "Jusqu’au"} {a.arret && "le "}{jourCourt(a.arret ?? a.echeance)}</Link>;
}
