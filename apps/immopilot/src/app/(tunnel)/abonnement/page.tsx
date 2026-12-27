import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Activation, Ouverture } from "@/components/tunnel/carte";
import { EnTete, TitreTunnel, UneColonne } from "@/components/tunnel/cadre";
import { AutresEspaces, SeDeconnecter } from "@/components/tunnel/espaces";
import { estFormule } from "@/content/offre";
import { essaiDejaUtilise } from "@/lib/abonnement/essai";
import { inscriptionsOuvertes } from "@/lib/abonnement/stripe";
import { getMembers, lireSession } from "@/lib/session";
export const metadata: Metadata = { title: "Votre carte" };
const ERREURS: Record<string, string> = { carte: "Votre banque n’a pas confirmé la carte. Rien n’a été prélevé. Réessayez, ou utilisez une autre carte.", expire: "Le formulaire avait expiré. En voici un nouveau, rien n’a été prélevé." };

export default async function Page({ searchParams }: { searchParams: Promise<{ formule?: string; erreur?: string; attente?: string; n?: string }> }) {
  const q = await searchParams; const s = await lireSession(); const { etat, formule } = s.acces;
  if (etat !== "jamais" && etat !== "termine") redirect("/tableau-de-bord");
  const autres = s.memberships.filter((m) => m.id !== s.org); const reprise = etat === "termine";
  const haut = <EnTete etape={reprise ? undefined : 2} droite={<SeDeconnecter email={s.profile.email} />} />; const bas = autres.length > 0 && <AutresEspaces liste={autres} />;
  if (q.attente) return <>{haut}<UneColonne><Ouverture session={q.attente} essais={Number(q.n) || 1} /></UneColonne></>;
  if (!s.caps.proprietaire) { const chef = (await getMembers()).filter((m) => m.role === "proprietaire").map((m) => m.name).join(", "); return <>{haut}<UneColonne><TitreTunnel sous={`L’abonnement de « ${s.orgName} » est géré par ${chef || "le propriétaire de l’espace"}. Demandez-lui de ${reprise ? "le reprendre" : "l’activer"} : votre accès s’ouvrira aussitôt.`}>{reprise ? "Cet espace est en lecture seule" : "Cet espace n’est pas encore ouvert"}</TitreTunnel>{bas}</UneColonne></>; }
  if (!(await inscriptionsOuvertes())) return <>{haut}<UneColonne><TitreTunnel sous="Le paiement en ligne est en cours de mise en service. Aucune carte ne vous est demandée pour le moment.">{reprise ? "La reprise en ligne n’est pas encore possible" : "Votre espace n’est pas encore ouvert"}</TitreTunnel>{bas}</UneColonne></>;
  return <>{haut}<Activation formule={estFormule(q.formule) ? q.formule : (formule ?? "mensuel")} email={s.profile.email} espace={s.orgName} dejaEssaye={await essaiDejaUtilise(s.uid, s.org)} reprise={reprise} erreur={ERREURS[q.erreur ?? ""]} />{bas && <div className="mx-auto w-full max-w-[34rem] px-5 pb-12">{bas}</div>}</>;
}
