import Link from "next/link";
import { EXPERIENCE } from "@/content/experience";
import { ESSAI_JOURS } from "@/content/offre";
import { ARTICLES } from "@/content/blog";
import { jour } from "@/lib/dates";
import { comparer } from "@/lib/mesure/experience";
import type { Mesure } from "@/lib/mesure/serveur";
import { cn } from "@/lib/utils";
import { Badge, Panel } from "../ui/misc";

export const PERIODES: [number, string, string][] = [[7, "7 jours", "7 j"], [30, "30 jours", "30 j"], [90, "3 mois", "3 m."], [365, "12 mois", "12 m."]];
const n = (x: number) => x.toLocaleString("fr-FR");
/** Un taux n'existe que si l'étape précédente a été comptée, et comptée en entier. */
const taux = (a: number, b: number) => (b > 0 && a <= b ? a / b : null);
const pc = (t: number | null) => (t === null ? "—" : `${(t * 100).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} %`);
const LIEUX: Record<string, string> = { entete: "En-tête", hero: "Premier écran", demonstration: "Démonstration", tarifs: "Tarifs", final: "Appel final", blog: "Articles", pied: "Pied de page" };
const PAGES: Record<string, string> = { "/": "Accueil", "/blog": "Blog", "/inscription": "Inscription", "/conditions": "Conditions générales", "/confidentialite": "Confidentialité", "/mentions-legales": "Mentions légales", ...Object.fromEntries(ARTICLES.map((a) => [`/blog/${a.slug}`, a.titre])) };

const Barre = ({ t, className }: { t: number | null; className?: string }) => <span aria-hidden className={cn("block h-1.5 min-w-14 flex-1 overflow-hidden rounded-full bg-[#eceff4]", className)}>{t !== null && t > 0 && <span className="block h-full rounded-full bg-brand" style={{ width: `max(3px, ${Math.min(100, t * 100)}%)` }} />}</span>;
const Tuile = ({ nom, valeur, detail }: { nom: string; valeur: number; detail?: string }) => <div className="px-4 py-3.5"><dt className="text-sm text-muted">{nom}</dt><dd className="num mt-0.5 text-xl font-semibold text-navy">{n(valeur)}{detail && <span className="ml-2 text-sm font-normal text-ink-2 max-sm:ml-0 max-sm:block">{detail}</span>}</dd></div>;
function Liste({ titre, colonne, lignes, vide }: { titre: string; colonne: string; lignes: { nom: string; nombre: number }[]; vide: string }) {
  const max = Math.max(1, ...lignes.map((l) => l.nombre));
  return (
    <Panel title={titre}>{lignes.length ? <table className="w-full"><thead className="sr-only"><tr><th scope="col">{titre}</th><th scope="col">{colonne}</th></tr></thead><tbody className="divide-y">{lignes.map((l) => <tr key={l.nom}><th scope="row" className="w-[58%] py-2.5 pl-4 pr-3 text-left font-normal sm:w-1/2">{l.nom}</th><td className="py-2.5 pr-4"><span className="flex items-center gap-3"><Barre t={l.nombre / max} /><span className="num w-10 text-right sm:w-12">{n(l.nombre)}</span></span></td></tr>)}</tbody></table> : <p className="p-4 text-muted">{vide}</p>}</Panel>
  );
}

/** Le tableau de suivi. Rien n'est estimé : sans donnée, un tiret. */
export function Suivi({ m, periode, reel }: { m: Mesure | null; periode: number; reel: boolean }) {
  if (!m) return <Panel title="Fréquentation et abonnements"><p className="p-4 text-muted">Les chiffres ne peuvent pas être lus pour l’instant. Vérifiez que SUPABASE_SECRET_KEY est enregistrée dans Vercel.</p></Panel>;
  const v = (k: string) => m.visites[k] ?? 0, s = (k: string) => m.serveur[k] ?? 0;
  const etapes: [string, string, number, number | null][] = [
    ["Visites du site", "Une visite dure tant que la page reste ouverte", v("page_vue"), null],
    ["Clic sur un bouton d’inscription", "", v("cta"), taux(v("cta"), v("page_vue"))],
    ["Inscription commencée", "Le visiteur a rempli un premier champ", v("inscription_commencee"), taux(v("inscription_commencee"), v("cta"))],
    ["Compte créé", "", s("inscription_terminee"), taux(s("inscription_terminee"), v("inscription_commencee"))],
    ["Carte enregistrée, essai commencé", "", s("essai_commence"), taux(s("essai_commence"), s("inscription_terminee"))],
  ];
  const de = (etats: string[], f?: string) => m.abonnements.filter((a) => etats.includes(a.etat) && (!f || a.formule === f)).reduce((t, a) => t + a.nombre, 0); const actifs = de(["active", "past_due"]);
  const conversion = taux(m.essais.convertis, m.essais.finis); const [reference, ...autres] = EXPERIENCE.variantes.map((x) => m.versions.find((y) => y.id === x.id) ?? { id: x.id, visites: 0, clics: 0, comptes: 0 }); const jours = EXPERIENCE.debut ? Math.floor((Date.now() - Date.parse(EXPERIENCE.debut)) / 864e5) : 0; // eslint-disable-line react-hooks/purity -- composant serveur, rendu une fois par demande
  return (
    <>
      <Panel title="Du site à l’abonnement" action={<nav aria-label="Période" className="flex shrink-0 gap-0.5 max-sm:-mr-2">{PERIODES.map(([j, nom, court]) => <Link key={j} aria-label={nom} href={`/pilotage?periode=${j}`} scroll={false} aria-current={j === periode ? "true" : undefined} className={cn("whitespace-nowrap rounded-md px-1.5 py-2 text-sm font-medium sm:px-2.5 sm:py-1.5", j === periode ? "bg-brand-wash text-brand-ink" : "text-ink-2 hover:bg-canvas")}><span className="max-sm:hidden">{nom}</span><span className="sm:hidden">{court}</span></Link>)}</nav>}>
        <table className="w-full"><thead><tr className="border-b text-left text-sm text-muted"><th scope="col" className="px-4 py-2.5 font-normal">Étape</th><th scope="col" className="w-16 px-2 py-2.5 text-right font-normal sm:w-20">Nombre</th><th scope="col" className="w-20 px-4 py-2.5 font-normal max-sm:text-right sm:w-[38%]"><span className="max-sm:hidden">Depuis l’étape précédente</span><span className="sm:hidden">Passage</span></th></tr></thead>
          <tbody className="divide-y">{etapes.map(([nom, detail, nombre, t], i) => <tr key={nom}><th scope="row" className="px-4 py-3 text-left font-medium">{nom}{detail && <span className="block text-sm font-normal text-muted max-sm:hidden">{detail}</span>}</th><td className="num px-2 py-3 text-right text-lg font-semibold text-navy">{n(nombre)}</td><td className="px-4 py-3">{i > 0 && <span className="flex items-center gap-3 max-sm:justify-end"><Barre t={t} className="max-sm:hidden" /><span className="num w-14 whitespace-nowrap text-right">{pc(t)}</span></span>}</td></tr>)}</tbody></table>
        <p className="border-t px-4 py-3 text-sm text-muted">{m.depuis ? `Première visite comptée le ${jour(m.depuis)}.` : "Aucune visite comptée pour l’instant."} Les visiteurs qui demandent à ne pas être suivis, et les robots, ne sont pas comptés : le nombre réel de visites est un peu plus élevé.</p>
      </Panel>
      <Panel title="Abonnements" action={!reel && <Badge tone="brand">Mode test</Badge>}>
        <dl className="grid grid-cols-2 divide-line max-sm:divide-y sm:grid-cols-4 sm:divide-x [&>div]:border-line"><Tuile nom="En essai" valeur={de(["trialing"])} /><Tuile nom="Abonnés au mois" valeur={de(["active", "past_due"], "mensuel")} detail={actifs ? pc(de(["active", "past_due"], "mensuel") / actifs) : undefined} /><Tuile nom="Abonnés à l’année" valeur={de(["active", "past_due"], "annuel")} detail={actifs ? pc(de(["active", "past_due"], "annuel") / actifs) : undefined} /><Tuile nom="Paiement en attente" valeur={de(["past_due"])} /></dl>
        <dl className="grid grid-cols-2 border-t divide-line max-sm:divide-y sm:grid-cols-4 sm:divide-x"><Tuile nom="Résiliations demandées" valeur={s("resiliation")} detail="sur la période" /><Tuile nom="Abonnements terminés" valeur={s("abonnement_termine")} detail="sur la période" /><Tuile nom="Paiements refusés" valeur={s("paiement_echoue")} detail="sur la période" /><Tuile nom="Essais devenus abonnements" valeur={m.essais.convertis} detail={m.essais.finis ? `sur ${n(m.essais.finis)}, soit ${pc(conversion)}` : "aucun essai terminé"} /></dl>
        {!reel && <p className="border-t px-4 py-3 text-sm text-muted">Stripe est en mode test : les comptes, essais et abonnements comptés ici viennent de vos vérifications. Ils n’apparaîtront plus en mode réel.</p>}
      </Panel>
      <Panel title="Fidélité des abonnés"><table className="w-full"><thead><tr className="border-b text-left text-sm text-muted"><th scope="col" className="py-2.5 pl-4 pr-1 font-normal">Ancienneté</th><th scope="col" className="px-1.5 py-2.5 text-right font-normal sm:px-2">Concernés</th><th scope="col" className="px-1.5 py-2.5 text-right font-normal sm:px-2">Restés</th><th scope="col" className="py-2.5 pl-1.5 pr-4 text-right font-normal sm:w-20">Part</th></tr></thead>
        <tbody className="divide-y">{m.retention.map((r) => <tr key={r.mois}><th scope="row" className="py-2.5 pl-4 pr-1 text-left font-normal">{r.mois} mois</th><td className="num px-1.5 py-2.5 text-right sm:px-2">{r.abonnes ? n(r.abonnes) : "—"}</td><td className="num px-1.5 py-2.5 text-right sm:px-2">{r.abonnes ? n(r.restes) : "—"}</td><td className="num whitespace-nowrap py-2.5 pl-1.5 pr-4 text-right font-medium">{pc(taux(r.restes, r.abonnes))}</td></tr>)}</tbody></table></Panel>
      <div className="grid gap-5 lg:grid-cols-2">
        <Liste titre="Boutons d’inscription cliqués" colonne="Visites" lignes={m.lieux.map((l) => ({ ...l, nom: LIEUX[l.nom] ?? l.nom }))} vide="Aucun clic compté sur la période." />
        <Liste titre="Intérêt pour les tarifs" colonne="Visites" lignes={[{ nom: "Lien « Tarifs » cliqué", nombre: v("tarifs_clic") }, { nom: "Tarifs affichés à l’écran", nombre: v("tarifs_vus") }, { nom: "Formule annuelle choisie", nombre: v("formule_annuelle") }, { nom: "Formule mensuelle choisie", nombre: v("formule_mensuelle") }].filter((l) => l.nombre)} vide="Aucune visite de la section des tarifs sur la période." />
      </div>
      <Liste titre="Pages consultées" colonne="Visites" lignes={m.pages.map((p) => ({ ...p, nom: PAGES[p.nom] ?? p.nom }))} vide="Aucune page consultée sur la période." />
      {EXPERIENCE.active && <Panel title={`Test en cours : ${EXPERIENCE.id}`}><table className="w-full"><thead><tr className="border-b text-left text-sm text-muted"><th scope="col" className="px-4 py-2.5 font-normal">Version</th><th scope="col" className="px-2 py-2.5 text-right font-normal">Visites</th><th scope="col" className="px-2 py-2.5 text-right font-normal">Clics</th><th scope="col" className="px-2 py-2.5 text-right font-normal">Comptes</th><th scope="col" className="px-4 py-2.5 text-right font-normal">Taux de clic</th></tr></thead>
        <tbody className="divide-y">{[reference, ...autres].map((x) => <tr key={x.id}><th scope="row" className="px-4 py-2.5 text-left font-medium">{x.id}{x !== reference && <span className="block text-sm font-normal text-muted">{comparer({ visites: reference.visites, reussites: reference.clics }, { visites: x.visites, reussites: x.clics }, jours, autres.length).texte}</span>}</th><td className="num px-2 py-2.5 text-right">{n(x.visites)}</td><td className="num px-2 py-2.5 text-right">{n(x.clics)}</td><td className="num px-2 py-2.5 text-right">{n(x.comptes)}</td><td className="num px-4 py-2.5 text-right">{pc(taux(x.clics, x.visites))}</td></tr>)}</tbody></table></Panel>}
      <p className="text-sm text-muted">Un essai dure {ESSAI_JOURS} jours : la conversion ne porte que sur ceux arrivés à leur terme pendant la période. La fidélité se compte depuis le premier paiement.</p>
    </>
  );
}
