import { FORMULES, prix } from "../../content/offre.ts";
import { jour, jourCourt as sansAnnee } from "../dates.ts";
import { gabarit, type Contenu } from "../gabarit-email.ts";
import { aVenir, joursAvant, type Ligne, type Modele } from "./etat.ts";

const RUBRIQUE = "Paramètres, rubrique Abonnement";
const PIED = "Email de service, envoyé au propriétaire de l’espace. Il concerne votre abonnement à PILOT IMMO.";
const dans = (n: number) => (n <= 0 ? "aujourd’hui" : n === 1 ? "demain" : `dans ${["", "", "deux", "trois"][n] ?? n} jours`);

export type ModeleEmail = Modele | "echec" | "suppression";
type Contexte = { ligne: Pick<Ligne, "plan" | "next_plan" | "amount_cents" | "trial_end" | "period_end" | "cancel_at" | "status">; espace: string; site: string; /** Dernier refus de paiement : montant et prochaine tentative. */ echec?: { centimes: number; prochaine: string | null }; paiementRefuse?: boolean; maintenant?: number };
export function email(modele: ModeleEmail, { ligne: l, espace, site, echec, paiementRefuse, maintenant }: Contexte): { sujet: string; html: string; text: string } {
  /* Le montant réellement prélevé à la prochaine échéance, pas celui de la page d’accueil. */ const v = aVenir(l), m = prix(v.centimes), f = FORMULES[v.formule], annuel = v.formule === "annuel";
  const gerer = { texte: "Gérer mon abonnement", url: `${site}/parametres?section=abonnement` }, arreter = { ...gerer, texte: "Gérer ou résilier mon abonnement" }, ouvrir = { texte: "Ouvrir mon espace", url: `${site}/tableau-de-bord` };
  const formule: [string, string] = ["Formule", `${f.titre}, ${m} ${f.parPeriode}`];
  const c: Contenu & { sujet: string } = (() => { switch (modele) {
    case "essai": { const fin = jour(l.trial_end); return { sujet: `Votre essai est ouvert jusqu’au ${fin}`, titre: "Votre essai est ouvert", intro: [`Vous avez accès à tout PILOT IMMO, avec votre équipe, jusqu’au ${fin}. Rien n’a été prélevé.`],
      faits: [["Aujourd’hui", "0 €"], ["Fin de l’essai", fin], ["Premier paiement", `${m}, le ${fin}`], ["Ensuite", annuel ? "Une fois par an, au même prix" : "Chaque mois, au même prix"]],
      suite: [`Si PILOT IMMO ne vous convient pas, résiliez avant le ${sansAnnee(l.trial_end!)} dans ${RUBRIQUE} : rien ne sera prélevé. Nous vous écrirons une semaine avant, puis trois jours avant.`], bouton: ouvrir, lien: arreter, pied: PIED }; }
    case "rappel": { const fin = jour(l.trial_end), n = joursAvant(l.trial_end!, maintenant); return { sujet: `Votre essai se termine le ${sansAnnee(l.trial_end!)} : ${m} seront prélevés`, titre: `Votre essai se termine ${dans(n)}`, intro: [`Votre abonnement commence le ${fin}. Ce jour-là, ${m} seront prélevés sur votre carte${annuel ? ", en un seul paiement pour un an" : ", puis chaque mois"}.`],
      faits: [["Fin de l’essai", fin], ["Prélèvement", `${m}, le ${fin}`], formule],
      suite: ["Vous continuez ? Vous n’avez rien à faire.", `Vous préférez arrêter ? Avant le ${sansAnnee(l.trial_end!)}, ouvrez ${RUBRIQUE}, puis « Résilier ». Rien ne sera prélevé.`], bouton: arreter, pied: PIED }; }
    case "abonne": return { sujet: "Votre abonnement a repris", titre: "Votre espace est de nouveau ouvert", intro: ["Votre paiement est accepté. Vous et votre équipe pouvez de nouveau travailler dans PILOT IMMO, avec toutes vos données."],
      faits: [["Payé aujourd’hui", m], formule, ["Prochain paiement", `${m}, le ${jour(l.period_end)}`]], suite: [`Vous pouvez résilier à tout moment dans ${RUBRIQUE}.`], bouton: ouvrir, pied: PIED };
    case "renouvellement": { const le = jour(l.period_end); return { sujet: annuel ? `Votre abonnement annuel se renouvelle le ${le}` : `Votre abonnement devient mensuel le ${le}`, titre: "Votre abonnement se renouvelle bientôt", intro: [`Votre année se termine le ${le}. Ce jour-là, ${annuel ? `${m} seront prélevés sur votre carte pour une nouvelle année` : `votre abonnement passe en formule mensuelle : ${m} seront prélevés sur votre carte, puis chaque mois`}.`],
      faits: [["Renouvellement", le], formule], suite: ["Vous continuez ? Vous n’avez rien à faire.", `Vous préférez arrêter ? Avant le ${sansAnnee(l.period_end!)}, ouvrez ${RUBRIQUE}, puis « Résilier ».`], bouton: arreter, pied: PIED }; }
    case "resiliation": { const le = jour(l.cancel_at); return { sujet: "Votre résiliation est confirmée", titre: "Résiliation confirmée", intro: [l.status === "trialing" ? `Votre essai s’arrêtera le ${le}. Rien ne sera prélevé.` : `Votre abonnement s’arrêtera le ${le}. Aucun autre paiement ne sera prélevé.`, "D’ici là, vous gardez l’accès complet. Ensuite, votre espace passera en lecture seule : vous pourrez encore consulter et exporter vos données."],
      suite: ["Vous changez d’avis ? Vous pouvez revenir sur cette décision jusqu’à cette date, au même endroit."], bouton: gerer, pied: PIED }; }
    case "maintien": { const le = jour(l.trial_end && l.status === "trialing" ? l.trial_end : l.period_end); return { sujet: "Votre abonnement continue", titre: "Votre résiliation est annulée", intro: ["Votre abonnement continue dans les mêmes conditions."], faits: [["Prochain paiement", `${m}, le ${le}`], formule], suite: [`Vous pouvez résilier à tout moment dans ${RUBRIQUE}.`], bouton: gerer, pied: PIED }; }
    case "fin": return { sujet: "Votre abonnement est terminé", titre: "Votre espace est passé en lecture seule", intro: [paiementRefuse ? `Le paiement de ${m} n’a pas abouti malgré plusieurs tentatives. L’abonnement de « ${espace} » a donc pris fin.` : `L’abonnement de « ${espace} » est terminé. Aucun autre paiement ne sera prélevé.`, "Vos données sont toujours là : vous pouvez les consulter et les exporter."],
      suite: ["Nous les gardons au moins douze mois. Aucune suppression n’aura lieu sans un email envoyé au moins trente jours avant.", "Vous pouvez reprendre l’abonnement quand vous voulez : tout redeviendra modifiable aussitôt."], bouton: gerer, pied: PIED };
    case "echec": { const e = echec ?? { centimes: l.amount_cents ?? 0, prochaine: null }; const x = prix(e.centimes); return { sujet: `Le paiement de ${x} n’a pas abouti`, titre: "Votre paiement n’a pas abouti", intro: [`La banque a refusé le paiement de ${x} pour l’espace « ${espace} ».`, `Votre accès reste ouvert. ${e.prochaine ? `Une nouvelle tentative est prévue le ${jour(e.prochaine)}.` : "Le paiement sera présenté à nouveau les jours suivants."}`],
      suite: ["Pour régler tout de suite ou changer de carte, ouvrez votre abonnement. Si aucune tentative n’aboutit, l’espace passera en lecture seule."], bouton: { ...gerer, texte: "Régler mon abonnement" }, pied: PIED }; }
    case "suppression": return { sujet: "Votre espace est supprimé", titre: "Espace supprimé, abonnement arrêté", intro: [`L’espace « ${espace} » et ses données ont été supprimés à votre demande.`, "L’abonnement est arrêté : aucun autre paiement ne sera prélevé."], bouton: { texte: "Aller sur PILOT IMMO", url: site }, pied: PIED };
  } })();
  return { sujet: c.sujet, ...gabarit(c) };
}
