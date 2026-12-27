"use client";
import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { Eye, EyeOff } from "lucide-react";
import { accueil } from "@/content/accueil";
import { ESSAI_JOURS, FORMULES, OFFRE, prix, type Formule } from "@/content/offre";
import { signUp } from "@/lib/actions/account";
import { mesurer, varianteVue } from "@/lib/mesure/client";
import { cn } from "@/lib/utils";
import { CheckMail } from "../auth/forms";
import { boutonSite } from "../site/bouton";
import { ChoixFormule } from "../site/tarifs";
import { Field, Input } from "../ui/field";
import { DeuxColonnes, EnTete, Lignes, TitreTunnel, UneColonne } from "./cadre";
import { LigneFormule } from "./formule";

const lien = "font-medium text-brand-ink hover:underline";
type Nom = "first_name" | "last_name" | "email" | "password" | "confirm"; type Valeurs = Record<Nom, string>;
/** Vérifications immédiates, au moment où l'on quitte un champ. Le serveur refait les siennes. */
const REGLES: Record<Nom, (v: Valeurs) => string | null> = {
  first_name: (v) => (v.first_name.trim() ? null : "Indiquez votre prénom"), last_name: (v) => (v.last_name.trim() ? null : "Indiquez votre nom"),
  email: (v) => (!v.email.trim() ? "Indiquez votre adresse email" : /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email.trim()) ? null : "Cette adresse semble incomplète"),
  password: (v) => (v.password.length >= 8 ? null : "8 caractères au minimum"), confirm: (v) => (v.confirm && v.confirm === v.password ? null : v.confirm ? "Les deux mots de passe sont différents" : "Saisissez à nouveau le mot de passe"),
};
const ORDRE = Object.keys(REGLES) as Nom[]; const VIDE = Object.fromEntries(ORDRE.map((n) => [n, ""])) as Valeurs;

function Compte({ suite, formule, email, bouton, apres }: { suite: string; formule?: Formule; email?: string; bouton: string; apres?: React.ReactNode }) {
  const [v, setV] = useState<Valeurs>({ ...VIDE, email: email ?? "" }); const [err, setErr] = useState<Partial<Valeurs>>({}); const [general, setGeneral] = useState<{ texte: string; existe?: boolean } | null>(null);
  const [voir, setVoir] = useState(false); const [envoye, setEnvoye] = useState<string | null>(null); const [occupe, demarrer] = useTransition(); const commence = useRef(false); const form = useRef<HTMLFormElement>(null);
  const montrer = (e: Partial<Valeurs>) => { setErr(e); const n = ORDRE.find((x) => e[x]); if (n) form.current?.querySelector<HTMLInputElement>(`#${n}`)?.focus(); };
  const envoyer = (e: React.FormEvent) => {
    e.preventDefault(); setGeneral(null); const faux = Object.fromEntries(ORDRE.flatMap((n) => { const m = REGLES[n](v); return m ? [[n, m]] : []; })); if (Object.keys(faux).length) return montrer(faux);
    demarrer(async () => { const r = await signUp(v, suite, varianteVue()); if (!r.ok) { if (r.fields) montrer(r.fields); else setGeneral({ texte: r.error, existe: r.confirm === "existe" }); } else if (r.data?.suite) { window.location.assign(r.data.suite); await new Promise(() => {}); /* le bouton reste occupé jusqu'à la page suivante */ } else setEnvoye(r.data!.email); });
  };
  const champ = (n: Nom, label: string, x: React.ComponentProps<"input"> & { hint?: string } = {}) => { const { hint, ...p } = x; const secret = p.type === "password"; return (
    <Field label={label} htmlFor={n} error={err[n]} hint={hint}><span className="relative block"><Input id={n} name={n} value={v[n]} required aria-invalid={!!err[n] || undefined} className={cn("h-12 rounded-lg text-[1rem]", secret && "pr-12")} {...p} type={secret && voir ? "text" : p.type}
      onChange={(e) => { if (!commence.current) { commence.current = true; mesurer("inscription_commencee", formule ? { formule } : {}); } setV({ ...v, [n]: e.target.value }); if (err[n]) setErr({ ...err, [n]: undefined }); }}
      onBlur={() => { if (v[n]) { const m = REGLES[n](v); setErr({ ...err, [n]: m ?? undefined }); } }} />{n === "password" && <button type="button" onClick={() => setVoir(!voir)} aria-pressed={voir} aria-label="Afficher les mots de passe" className="absolute right-0 top-0 grid size-12 place-items-center text-muted hover:text-ink">{voir ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}</button>}</span></Field>); };
  if (envoye) return <CheckMail title="Confirmez votre adresse" email={envoye} suite={suite} />;
  return (
    <form ref={form} method="post" onSubmit={envoyer} noValidate className="space-y-5">
      {general && <div role="alert" className="rounded-lg border border-bad-line bg-bad-wash px-4 py-3 text-[0.9375rem] leading-6 text-bad">{general.texte}{general.existe && <> <Link href={`/connexion?suite=${encodeURIComponent(suite)}`} className="font-medium underline">Me connecter</Link></>}</div>}
      <div className="grid grid-cols-2 gap-4 max-[22rem]:grid-cols-1">{champ("first_name", "Prénom", { autoComplete: "given-name" })}{champ("last_name", "Nom", { autoComplete: "family-name" })}</div>
      {champ("email", "Adresse email", { type: "email", autoComplete: "username", inputMode: "email", readOnly: !!email, spellCheck: false })}
      {champ("password", "Mot de passe", { type: "password", autoComplete: "new-password", hint: "8 caractères au minimum." })}
      {champ("confirm", "Confirmez le mot de passe", { type: "password", autoComplete: "new-password" })}
      <button type="submit" aria-busy={occupe || undefined} disabled={occupe} className={cn(boutonSite(), "mt-1 w-full disabled:opacity-60")}>{occupe ? "Création du compte…" : bouton}</button>
      {apres}
    </form>
  );
}
const Accord = () => <>En créant un compte, vous acceptez les <Link href="/conditions" target="_blank" className={lien}>conditions générales</Link>. La page <Link href="/confidentialite" target="_blank" className={lien}>Confidentialité</Link> explique ce que deviennent vos données.</>;
const DEROULE = accueil.tarifs.deroule.jours;

/** Étape 1 : le compte. La formule reste visible et modifiable. */
export function Inscription({ formule: choisie }: { formule: Formule | null }) {
  const [formule, setFormule] = useState<Formule>(choisie ?? "mensuel"); const f = FORMULES[formule];
  const choisir = (x: Formule) => { setFormule(x); window.history.replaceState(null, "", `/inscription?formule=${x}`); };
  const suite = <Lignes lignes={[["Aujourd’hui : 0 €", "Vous créez votre compte, puis vous enregistrez votre carte. Elle n’est pas débitée."], [DEROULE.essai[0], DEROULE.essai[1]], [DEROULE.rappel[0], DEROULE.rappel[1]], [DEROULE.fin[0], <>{prix(f.centimes)} {formule === "annuel" ? "en un seul paiement, puis une fois par an" : "puis chaque mois"}, sauf si vous avez résilié avant.</>]]} />;
  return (
    <><EnTete etape={1} droite={<><span className="max-sm:hidden">Déjà client ? </span><Link href={`/connexion?suite=${encodeURIComponent(`/abonnement?formule=${formule}`)}`} className={lien}>Connexion</Link></>} />
      <DeuxColonnes titreOffre="Votre formule" offre={<>
        <LigneFormule formule={formule} onChange={choisir} ouvert={!choisie} className="lg:hidden" />
        <div className="max-lg:hidden"><h2 className="text-h3 font-semibold text-navy">{OFFRE}</h2><p className="mb-5 mt-1 text-corps text-ink-2">{ESSAI_JOURS} jours gratuits, puis la formule de votre choix.</p><ChoixFormule compact valeur={formule} onChange={choisir} /><div className="mt-9">{suite}</div></div>
      </>}>
        <TitreTunnel etape={1} sous="Il ouvre l’espace de votre agence. Vous pourrez ensuite y inviter votre équipe.">Créez votre compte</TitreTunnel>
        <Compte key="compte" suite={`/abonnement?formule=${formule}`} formule={formule} bouton="Créer mon compte" apres={<><p className="text-[0.9375rem] leading-6 text-ink-2">0 € aujourd’hui. Votre carte est demandée à l’étape suivante, sans être débitée.</p><p className="text-[0.875rem] leading-6 text-muted"><Accord /></p></>} />
        <div className="mt-10 border-t border-line pt-8 lg:hidden"><h2 className="mb-4 text-corps font-semibold text-navy">Comment ça se passe</h2>{suite}</div>
      </DeuxColonnes></>
  );
}
/** Le collaborateur invité : ni formule, ni carte. */
export function InscriptionInvitee({ suite, email }: { suite: string; email?: string }) {
  return (
    <><EnTete droite={<Link href={`/connexion?suite=${encodeURIComponent(suite)}`} className={lien}>J’ai déjà un compte</Link>} />
      <UneColonne><TitreTunnel sous="Votre agence gère l’abonnement : aucune carte ne vous est demandée.">Créez votre compte pour rejoindre votre agence</TitreTunnel><Compte suite={suite} email={email} bouton="Créer mon compte" apres={<p className="text-[0.875rem] leading-6 text-muted"><Accord /></p>} /></UneColonne></>
  );
}
