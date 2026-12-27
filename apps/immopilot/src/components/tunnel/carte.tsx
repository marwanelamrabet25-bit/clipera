"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { CheckoutElementsProvider, PaymentElement, useCheckoutElements } from "@stripe/react-stripe-js/checkout";
import { loadStripe } from "@stripe/stripe-js/pure";
import type { Appearance, Stripe } from "@stripe/stripe-js";
import { Lock } from "lucide-react";
import { ESSAI_JOURS, FORMULES, OFFRE, prix, type Formule } from "@/content/offre";
import { preparerPaiement, type Paiement } from "@/lib/actions/abonnement";
import { jour, jourCourt } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { boutonSite } from "../site/bouton";
import { Skeleton } from "../ui/misc";
import { DeuxColonnes, Lignes, TitreTunnel } from "./cadre";
import { LigneFormule } from "./formule";

/** Le champ de carte appartient à Stripe : on lui donne seulement les couleurs de PILOT IMMO. */
const APPARENCE: Appearance = {
  theme: "stripe",
  variables: { colorPrimary: "#2c6fef", colorText: "#182230", colorTextSecondary: "#475467", colorTextPlaceholder: "#98a2b3", colorDanger: "#b42318", colorBackground: "#ffffff", fontFamily: "Geist, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif", fontSizeBase: "16px", borderRadius: "8px", gridRowSpacing: "20px", gridColumnSpacing: "16px" },
  rules: { ".Input": { border: "1px solid #d6dae1", boxShadow: "0 1px 2px rgb(16 24 40 / 0.05)", padding: "13px 12px" }, ".Input:focus": { border: "1px solid #3478f6", boxShadow: "0 0 0 3px rgb(52 120 246 / 0.15)" }, ".Label": { fontSize: "13.5px", fontWeight: "500", color: "#182230", marginBottom: "6px" } },
};
const charges = new Map<string, Promise<Stripe | null>>();
/** Stripe n'est chargé que sur cette page. Après un échec, on peut réessayer. */
const chargerStripe = (cle: string) => { let p = charges.get(cle); if (!p) { p = loadStripe(cle, { locale: "fr" }); p.catch(() => charges.delete(cle)); charges.set(cle, p); } return p; };
/** La politique de sécurité qui autorise Stripe vaut pour un vrai chargement de cette page, pas pour une arrivée interne depuis une autre. */
const chargementDirect = () => { const n = performance.getEntriesByType("navigation")[0]; return !n || new URL(n.name).pathname === "/abonnement"; };

type Props = { formule: Formule; email: string; espace: string; /** L'essai a déjà servi : premier paiement immédiat. */ dejaEssaye: boolean; /** L'espace existe et passe en lecture seule : on le rouvre. */ reprise: boolean; erreur?: string };
export function Activation({ formule: initiale, email, espace, dejaEssaye, reprise, erreur }: Props) {
  const [formule, setFormule] = useState(initiale); const [tour, setTour] = useState(0); const [p, setP] = useState<Paiement | null>(null); const [panne, setPanne] = useState<string | null>(null);
  useEffect(() => {
    if (!chargementDirect()) { window.location.reload(); return; }
    let ici = true;
    void preparerPaiement(formule).then((r) => { if (!ici) return; if (r.ok) setP(r.data!); else if (r.confirm === "deja") window.location.assign("/tableau-de-bord"); else setPanne(r.error); }, () => { if (ici) setPanne("La connexion au serveur a été interrompue. Rien n’a été prélevé."); });
    return () => { ici = false; };
  }, [formule, tour]);
  // Retour arrière après une activation : la page gardée en mémoire par le navigateur n'est plus valable.
  useEffect(() => { const f = (e: PageTransitionEvent) => { if (e.persisted) window.location.reload(); }; window.addEventListener("pageshow", f); return () => window.removeEventListener("pageshow", f); }, []);
  const recommencer = () => { setP(null); setPanne(null); setTour((t) => t + 1); };
  const choisir = (f: Formule) => { if (f === formule) return; setFormule(f); setP(null); setPanne(null); window.history.replaceState(null, "", `/abonnement?formule=${f}`); };
  const essai = p ? !!p.finEssai : !dejaEssaye; const x = FORMULES[formule], montant = prix(p?.centimes ?? x.centimes), fin = p?.finEssai; const attente = <Skeleton className="inline-block h-4 w-32 align-middle" />;
  return (
    <DeuxColonnes titreOffre="Récapitulatif" offre={<>
      <h2 className="text-h3 font-semibold text-navy max-lg:text-corps">{OFFRE}</h2><p className="mb-4 mt-0.5 text-[0.9375rem] text-ink-2 lg:mb-5 lg:text-corps">Pour l’espace « {espace} »</p>
      <LigneFormule formule={formule} onChange={choisir} essai={essai} />
      <div className="mt-6 lg:mt-8">{essai
        ? <Lignes lignes={[["Aujourd’hui", <strong key="0" className="font-semibold text-navy">0 €</strong>], [`Pendant ${ESSAI_JOURS} jours`, "Accès gratuit à tout le logiciel, avec votre équipe."], [fin ? `À partir du ${jour(fin)}` : <span key="d">À partir du {attente}</span>, `${montant} ${x.parPeriode}${formule === "annuel" ? ", en un seul paiement" : ""}, sauf résiliation avant cette date.`], ["Renouvellement", `Automatique, ${formule === "annuel" ? "une fois par an" : "chaque mois"}, au même prix.`], ["Résiliation", <>En ligne, dans Paramètres, rubrique Abonnement. {fin ? `Avant le ${jourCourt(fin)}` : "Avant cette date"}, rien n’est prélevé.</>]]} />
        : <Lignes lignes={[["Aujourd’hui", <strong key="0" className="font-semibold text-navy">{montant}</strong>], ["Ensuite", `${montant} ${formule === "annuel" ? "chaque année, à la même date, en un seul paiement" : "chaque mois, à la même date"}.`], ["Renouvellement", "Automatique, au même prix."], ["Résiliation", "En ligne, dans Paramètres, rubrique Abonnement. Vous gardez l’accès jusqu’à la fin de la période payée."]]} />}</div>
    </>}>
      <TitreTunnel etape={reprise || dejaEssaye ? undefined : 2} sous={essai ? "Elle ne sera pas débitée aujourd’hui. Vous la saisissez chez Stripe : PILOT IMMO ne voit pas votre numéro et ne le garde pas." : reprise ? "Vos données sont toujours là. Dès le paiement, vous et votre équipe pourrez de nouveau les modifier." : "Votre essai gratuit a déjà servi. L’abonnement de cet espace commence donc dès aujourd’hui."}>{essai ? "Enregistrez votre carte" : reprise ? "Reprenez votre abonnement" : "Ouvrez votre espace"}</TitreTunnel>
      {erreur && !panne && <Alerte>{erreur}</Alerte>}
      {panne ? <div><Alerte>{panne}</Alerte><button type="button" onClick={recommencer} className={boutonSite({ ton: "contour" })}>Réessayer</button></div>
        : p ? <Paiement key={p.secret} p={p} email={email} reprise={reprise} recommencer={recommencer} /> : <Attente />}
    </DeuxColonnes>
  );
}
const Alerte = ({ children }: { children: React.ReactNode }) => <div role="alert" className="mb-5 rounded-lg border border-bad-line bg-bad-wash px-4 py-3 text-[0.9375rem] leading-6 text-bad">{children}</div>;
const Attente = () => <div role="status" className="space-y-5"><span className="sr-only">Préparation du formulaire sécurisé…</span><div><Skeleton className="mb-2 h-4 w-32" /><Skeleton className="h-12" /></div><div className="grid grid-cols-2 gap-4"><div><Skeleton className="mb-2 h-4 w-24" /><Skeleton className="h-12" /></div><div><Skeleton className="mb-2 h-4 w-20" /><Skeleton className="h-12" /></div></div><Skeleton className="h-13" /></div>;

function Paiement({ p, email, reprise, recommencer }: { p: Paiement; email: string; reprise: boolean; recommencer: () => void }) {
  const [charge, setCharge] = useState(0); const [bloque, setBloque] = useState(false);
  const stripe = useMemo(() => chargerStripe(p.cle), [p.cle, charge]); // eslint-disable-line react-hooks/exhaustive-deps -- « charge » relance le chargement
  useEffect(() => { let ici = true; stripe.then((s) => { if (ici) setBloque(!s); }, () => { if (ici) setBloque(true); }); return () => { ici = false; }; }, [stripe]);
  // Le formulaire a une durée de vie : on le renouvelle avant qu'il n'expire, avec la date d'essai recalculée.
  useEffect(() => { const t = setTimeout(recommencer, Math.max(5e3, Date.parse(p.expire) - Date.now() - 6e4)); return () => clearTimeout(t); }, [p.expire, recommencer]);
  const options = useMemo(() => ({ clientSecret: p.secret, elementsOptions: { appearance: APPARENCE, loader: "auto" as const }, adaptivePricing: { allowed: false } }), [p.secret]);
  if (bloque) return <div><Alerte>Le formulaire de carte de Stripe n’a pas pu s’afficher. Vérifiez votre connexion, ou autorisez js.stripe.com si vous utilisez un bloqueur de contenu.</Alerte><button type="button" onClick={() => { setBloque(false); setCharge((c) => c + 1); }} className={boutonSite({ ton: "contour" })}>Réessayer</button></div>;
  return <CheckoutElementsProvider key={charge} stripe={stripe} options={options}><Formulaire p={p} email={email} reprise={reprise} recommencer={recommencer} /></CheckoutElementsProvider>;
}

function Formulaire({ p, email, reprise, recommencer }: { p: Paiement; email: string; reprise: boolean; recommencer: () => void }) {
  const c = useCheckoutElements(); const [pret, setPret] = useState(false); const [occupe, setOccupe] = useState(false); const [err, setErr] = useState<string | null>(null);
  const montant = prix(p.centimes), annuel = p.formule === "annuel", fin = p.finEssai;
  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault(); if (c.type !== "success" || occupe) return; setOccupe(true); setErr(null);
    const r = await c.checkout.confirm({ redirect: "if_required", returnUrl: `${window.location.origin}/abonnement/retour?session_id=${c.checkout.id}` }).catch(() => null);
    if (r?.type === "success") { window.location.assign(`/abonnement/retour?session_id=${r.session.id}`); return; } // le bouton reste occupé jusqu'à la page suivante
    setOccupe(false); setErr(r?.error.message || "Stripe n’a pas répondu. Rien n’a été prélevé. Réessayez.");
  };
  if (c.type === "error") return <div><Alerte>Le formulaire de carte n’a pas pu s’ouvrir. Rien n’a été prélevé.</Alerte><button type="button" onClick={recommencer} className={boutonSite({ ton: "contour" })}>Réessayer</button></div>;
  const bouton = fin ? `Activer mes ${ESSAI_JOURS} jours gratuits` : reprise ? `Payer ${montant} et reprendre` : `Payer ${montant} et ouvrir l’espace`;
  return (
    <form onSubmit={envoyer} aria-busy={occupe || undefined}>
      {p.test && <p className="mb-5 rounded-lg border border-warn-line bg-warn-wash px-4 py-3 text-[0.9375rem] leading-6 text-warn"><strong className="font-semibold">Mode test de Stripe.</strong> Aucun argent ne circule. Carte d’essai : <span className="num whitespace-nowrap">4242 4242 4242 4242</span>, une date à venir et trois chiffres.</p>}
      <div className={cn("relative", !pret && "min-h-56")}>{!pret && <div className="absolute inset-0"><Attente /></div>}<div className={cn(!pret && "opacity-0")}><PaymentElement onReady={() => setPret(true)} onLoadError={() => setErr("Le formulaire de carte n’a pas pu s’afficher. Rechargez la page.")} options={{ layout: { type: "tabs", defaultCollapsed: false }, terms: { card: "never" }, wallets: { applePay: "auto", googlePay: "auto", link: "never" } }} /></div></div>
      {err && <div className="mt-5 [&>div]:mb-0"><Alerte>{err}</Alerte></div>}
      <button type="submit" disabled={!pret || occupe} className={cn(boutonSite(), "mt-6 w-full disabled:opacity-60")}><Lock className="size-4" aria-hidden />{occupe ? "Un instant…" : bouton}</button>
      <p className="mt-3.5 text-corps leading-7 text-ink">{fin ? <><strong className="font-semibold">0 € aujourd’hui.</strong> Premier paiement de {montant} le {jour(fin)}, sauf si vous résiliez avant.</> : <><strong className="font-semibold">{montant} aujourd’hui</strong>, puis {annuel ? "chaque année" : "chaque mois"}. Vous pouvez résilier en ligne quand vous voulez.</>}</p>
      {fin && <p className="mt-1.5 text-[0.9375rem] leading-6 text-ink-2">Un email vous le rappellera trois jours avant, à l’adresse <span className="[overflow-wrap:anywhere] font-medium text-ink">{email}</span>.</p>}
      <p className="mt-4 text-[0.875rem] leading-6 text-muted">{fin ? "En activant votre essai" : "En payant"}, vous acceptez les <Link href="/conditions" target="_blank" className="font-medium text-brand-ink hover:underline">conditions générales</Link> et le renouvellement automatique de l’abonnement. Votre banque peut vous demander de confirmer {fin ? "l’enregistrement de la carte" : "le paiement"}.</p>
    </form>
  );
}
/** Stripe a accepté la carte, l'espace s'ouvre d'une seconde à l'autre. */
export function Ouverture({ session, essais }: { session: string; essais: number }) {
  const long = essais > 5; const revoir = `/abonnement/retour?session_id=${encodeURIComponent(session)}`;
  useEffect(() => { if (long) return; const t = setTimeout(() => window.location.assign(`${revoir}&n=${essais}`), 4e3); return () => clearTimeout(t); }, [revoir, essais, long]);
  if (long) return <div role="status"><TitreTunnel sous="Votre carte est bien enregistrée, mais la confirmation de Stripe se fait attendre. Vous n’avez pas à la saisir à nouveau : revenez dans quelques minutes, votre espace sera ouvert.">C’est un peu plus long que prévu</TitreTunnel><a href={revoir} className={boutonSite({ ton: "contour" })}>Vérifier maintenant</a></div>;
  return <div role="status"><TitreTunnel sous="Votre carte est bien enregistrée. Stripe finit de créer votre abonnement : votre espace s’ouvre dans quelques secondes.">Un instant</TitreTunnel><Skeleton className="h-2 w-full rounded-full" /></div>;
}
