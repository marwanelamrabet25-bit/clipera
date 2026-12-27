import type { Metadata } from "next";
import Link from "next/link";
import { EnTete, TitreTunnel, UneColonne } from "@/components/tunnel/cadre";
import { Inscription, InscriptionInvitee } from "@/components/tunnel/compte";
import { boutonSite } from "@/components/site/bouton";
import { estFormule } from "@/content/offre";
import { inscriptionsOuvertes } from "@/lib/abonnement/stripe";
import { invitationDans } from "@/lib/safe-path";
export const metadata: Metadata = { title: "Créer un compte" };

export default async function Page({ searchParams }: { searchParams: Promise<{ formule?: string; suite?: string; email?: string }> }) {
  const q = await searchParams; const invitation = invitationDans(q.suite);
  if (invitation) return <InscriptionInvitee suite={invitation} email={q.email} />;
  if (await inscriptionsOuvertes()) return <Inscription formule={estFormule(q.formule) ? q.formule : null} />;
  return (
    <><EnTete droite={<><span className="max-sm:hidden">Déjà client ? </span><Link href="/connexion" className="font-medium text-brand-ink hover:underline">Connexion</Link></>} />
      <UneColonne><TitreTunnel sous="Le paiement en ligne est en cours de mise en service. Tant qu’il n’est pas prêt, nous n’ouvrons pas de nouveau compte et nous ne demandons aucune carte.">Les inscriptions ne sont pas encore ouvertes</TitreTunnel><Link href="/" className={boutonSite({ ton: "contour" })}>Revenir au site</Link></UneColonne></>
  );
}
