"use client";
import { useState, useTransition } from "react";
import { Check, Copy, KeyRound } from "lucide-react";
import { toast } from "sonner";
import type { Reglage } from "@/lib/abonnement/reglages";
import { preparerStripe } from "@/lib/actions/pilotage";
import { Badge, Panel } from "../ui/misc";
import { Button } from "../ui/button";
import { useConfirm } from "../ui/overlay";

const ETATS: Record<Reglage["etat"], string> = { pret: "Déjà prêt", cree: "Créé", corrige: "Corrigé" };
export type Service = { manques: { nom: string; quoi: string }[]; stripe: boolean; reel: boolean; lienTest: string | null; dernierMessage: string | null; adresse: string };
const Copier = ({ texte, quoi }: { texte: string; quoi: string }) => { const [ok, setOk] = useState(false); return <Button size="sm" onClick={() => navigator.clipboard.writeText(texte).then(() => { setOk(true); setTimeout(() => setOk(false), 2000); }, () => toast.error("La copie n’a pas fonctionné. Sélectionnez le texte à la main."))}>{ok ? <Check /> : <Copy />}{ok ? "Copié" : "Copier"}<span className="sr-only"> {quoi}</span></Button>; };
const Code = ({ children, quoi }: { children: string; quoi: string }) => <div className="flex flex-wrap items-center gap-2 rounded-md border bg-canvas p-2"><code className="min-w-0 flex-1 basis-60 break-all px-1 font-mono text-sm">{children}</code><Copier texte={children} quoi={quoi} /></div>;

/** Ce qui sépare encore le site de ses premiers abonnés, en clair, sans deviner. */
export function MiseEnService({ manques, stripe, reel, lienTest, dernierMessage, adresse }: Service) {
  const [fait, setFait] = useState<{ reglages: Reglage[]; cleMessages: string | null } | null>(null); const [erreur, setErreur] = useState<string | null>(null); const [occupe, demarrer] = useTransition(); const confirm = useConfirm();
  const preparer = async (nouvelleCle = false) => {
    if (!(await confirm({ title: nouvelleCle ? "Refaire la clé des messages ?" : "Préparer votre compte Stripe ?", confirm: nouvelleCle ? "Refaire la clé" : "Préparer Stripe", body: nouvelleCle ? "L’ancienne clé cesse de fonctionner tout de suite. Les messages de Stripe seront refusés jusqu’à ce que la nouvelle soit enregistrée dans Vercel." : `L’offre, ses deux prix, la page de gestion des abonnés et la réception des messages vont être créés dans votre compte Stripe, en mode ${reel ? "réel" : "test"}. Aucun client n’est débité. Vous pouvez relancer cette action sans risque.` }))) return;
    demarrer(async () => { setErreur(null); const r = await preparerStripe(nouvelleCle); if (r.ok) setFait(r.data!); else setErreur(r.error); });
  };
  const pret = !manques.length; const etat: [string, "ok" | "brand" | "warn"] = !pret ? ["Fermées", "warn"] : lienTest ? ["Test seulement", "brand"] : ["Ouvertes", "ok"];
  return (
    <Panel title="Inscriptions" action={<Badge tone={etat[1]}>{etat[0]}</Badge>} bodyClassName="p-5">
      <h2 className="text-xl font-semibold text-navy">{!pret ? "Les visiteurs ne peuvent pas encore s’inscrire" : lienTest ? "Tout est prêt pour un essai avec une carte de test" : reel ? "Les visiteurs peuvent s’inscrire et payer" : "Les inscriptions sont ouvertes, avec des cartes de test"}</h2>
      <p className="mt-1.5 max-w-2xl text-ink-2">{!pret ? `Il reste ${manques.length === 1 ? "un réglage" : `${manques.length} réglages`} à enregistrer. En attendant, la page d’inscription l’annonce honnêtement et ne demande aucune carte.` : lienTest ? "Stripe est en mode test : les visiteurs voient encore les inscriptions fermées. Ouvrez ce lien dans une fenêtre privée pour faire le parcours vous-même, avec la carte 4242 4242 4242 4242." : reel ? "Stripe est en mode réel : les cartes enregistrées seront débitées à la fin des essais." : "Stripe est en mode test : aucun argent ne circule."}</p>
      {lienTest && pret && <div className="mt-4 max-w-2xl"><Code quoi="le lien de test">{lienTest}</Code></div>}
      {!pret && <ul className="mt-5 divide-y border-y">{manques.map((m, i) => <li key={i} className="grid gap-x-6 gap-y-0.5 py-3 sm:grid-cols-[15rem_minmax(0,1fr)]"><code className="break-all font-mono text-sm font-medium">{m.nom}</code><span className="text-ink-2">{m.quoi}.</span></li>)}</ul>}
      {fait && <div className="mt-5 rounded-lg border bg-canvas p-4" role="status"><h3 className="font-semibold text-navy">Votre compte Stripe est prêt</h3><ul className="mt-2 space-y-1.5">{fait.reglages.map((r) => <li key={r.nom} className="flex items-center gap-2.5"><Check className="size-4 shrink-0 text-ok" aria-hidden /><span className="min-w-0 flex-1">{r.nom}</span><span className="text-sm text-muted">{ETATS[r.etat]}</span></li>)}</ul>
        {fait.cleMessages && <div className="mt-4 border-t pt-4"><p className="font-medium">Dernière étape : copiez cette clé dans Vercel, sous le nom <code className="font-mono text-sm">STRIPE_WEBHOOK_SECRET</code>, puis redéployez.</p><p className="mb-2.5 mt-1 text-sm text-ink-2">Elle ne sera plus affichée. Ne l’envoyez à personne.</p><Code quoi="la clé des messages">{fait.cleMessages}</Code></div>}</div>}
      {erreur && <p role="alert" className="mt-5 rounded-lg border border-bad-line bg-bad-wash px-4 py-3 text-bad">{erreur}</p>}
      <div className="mt-5 flex flex-wrap items-center gap-2 border-t pt-5"><Button variant={stripe && !pret ? "primary" : "secondary"} disabled={!stripe} loading={occupe} onClick={() => void preparer()}>Préparer Stripe</Button>{stripe && pret && <Button variant="ghost" disabled={occupe} onClick={() => void preparer(true)}><KeyRound />Refaire la clé des messages</Button>}<p className="basis-full text-sm text-muted sm:basis-auto sm:pl-2">{!stripe ? "Disponible dès que la clé secrète de Stripe est enregistrée." : dernierMessage ? `Dernier message reçu de Stripe : ${dernierMessage}.` : "Aucun message reçu de Stripe pour l’instant."}</p></div>
      <p className="mt-3 text-sm text-muted">Ces réglages se trouvent dans Vercel, projet immopilot, rubrique Settings puis Environment Variables. Adresse du site utilisée : {adresse}</p>
    </Panel>
  );
}
