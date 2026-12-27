"use client";
import Link from "next/link";
import { useCallback, useEffect, useState, useTransition } from "react";
import { CreditCard, Download, ExternalLink, Repeat2 } from "lucide-react";
import { toast } from "sonner";
import { FORMULES, OFFRE, prix } from "@/content/offre";
import { garderAbonnement, garderFormule, mesFactures, ouvrirPortail, resilier, type Facture } from "@/lib/actions/abonnement";
import type { Acces } from "@/lib/abonnement/etat";
import { jour } from "@/lib/dates";
import { useApp } from "../app-context";
import { useRun } from "../records/bits";
import { Badge, Panel, Skeleton } from "../ui/misc";
import { Button } from "../ui/button";
import { useConfirm } from "../ui/overlay";

const APRES = "Votre espace passera ensuite en lecture seule : vos données resteront consultables et exportables.";
/** Une phrase qui dit où l'on en est, et ce qui va se passer. */
function situation(a: Acces): { titre: string; texte: string; pastille: [string, "ok" | "brand" | "warn" | "neutral"] } {
  const m = a.aPayer == null ? "" : prix(a.aPayer);
  switch (a.etat) {
    case "offert": return { titre: "Votre accès est offert", texte: "Tout PILOT IMMO vous est ouvert, sans abonnement. Aucune carte n’est enregistrée et rien ne sera prélevé.", pastille: ["Offert", "ok"] };
    case "jamais": return { titre: "Votre espace n’est pas encore ouvert", texte: "Activez votre essai gratuit pour commencer à travailler.", pastille: ["À activer", "neutral"] };
    case "essai": return a.arret ? { titre: `Votre essai s’arrêtera le ${jour(a.arret)}`, texte: `Rien ne sera prélevé. ${APRES}`, pastille: ["Résiliation demandée", "warn"] } : { titre: `Votre essai gratuit court jusqu’au ${jour(a.echeance)}`, texte: `Le premier paiement de ${m} aura lieu ce jour-là. Si vous résiliez avant, rien n’est prélevé. Un email vous le rappellera trois jours avant.`, pastille: ["Essai gratuit", "brand"] };
    case "actif": return a.arret ? { titre: `Votre abonnement s’arrêtera le ${jour(a.arret)}`, texte: `Aucun autre paiement ne sera prélevé. ${APRES}`, pastille: ["Résiliation demandée", "warn"] } : { titre: "Votre abonnement est actif", texte: `Prochain paiement : ${m}, le ${jour(a.echeance)}.`, pastille: ["Actif", "ok"] };
    case "impaye": return { titre: "Votre dernier paiement a été refusé", texte: a.ouvert ? "Votre accès reste ouvert pendant que Stripe présente à nouveau le paiement. Vous pouvez aussi régler tout de suite, ou changer de carte." : "Votre espace est en lecture seule. Réglez la facture ou changez de carte pour le rouvrir.", pastille: ["Paiement refusé", "warn"] };
    case "termine": return { titre: `Votre abonnement s’est terminé le ${jour(a.fin)}`, texte: "Votre espace est en lecture seule : vous pouvez consulter et exporter vos données. Reprenez l’abonnement quand vous voulez, tout redeviendra modifiable aussitôt.", pastille: ["Terminé", "neutral"] };
  }
}

export function Abonnement() {
  const { acces: a, caps, members } = useApp(); const { run, busy } = useRun(); const confirm = useConfirm(); const [factures, setFactures] = useState<Facture[] | null>(null); const [erreur, setErreur] = useState<string | null>(null); const [part, partir] = useTransition();
  const chef = caps.proprietaire, facture = chef && !!a.formule; const s = situation(a), vivant = a.etat === "essai" || a.etat === "actif" || a.etat === "impaye";
  const lire = useCallback(() => mesFactures().then((r) => { if (r.ok) { setFactures(r.data!); setErreur(null); } else setErreur(r.error); }, () => setErreur("La connexion a été interrompue.")), []);
  useEffect(() => { if (facture) void lire(); }, [facture, lire, a.etat]);
  const portail = (but: "carte" | "formule" | "coordonnees") => partir(async () => { const r = await ouvrirPortail(but); if (r.ok) { window.location.assign(r.data!.url); await new Promise((f) => setTimeout(f, 8e3)); } else toast.error(r.error); });
  const arreter = async () => {
    const m = prix(a.centimes ?? 0);
    if (await confirm({ title: "Résilier votre abonnement ?", confirm: "Résilier", cancel: "Garder mon abonnement", danger: true, body: a.etat === "essai" ? <>Vous gardez l’accès complet jusqu’au {jour(a.echeance)}. Rien ne sera prélevé. {APRES}</> : a.etat === "impaye" ? <>L’abonnement s’arrête tout de suite et le paiement de {m} ne sera plus présenté. {APRES.replace("passera ensuite", "passe").replace("resteront", "restent")}</> : <>Vous gardez l’accès complet jusqu’au {jour(a.echeance)}, fin de la période déjà payée. Aucun autre paiement ne sera prélevé. {APRES}</> }))
      run(resilier, "Résiliation enregistrée. Un email vous la confirme.");
  };
  const impayee = factures?.find((f) => f.etat === "a_payer" && f.page);
  return (
    <><Panel title="Votre abonnement" action={<Badge tone={s.pastille[1]}>{s.pastille[0]}</Badge>} bodyClassName="p-5">
      <h3 className="text-xl font-semibold text-navy">{s.titre}</h3><p className="mt-1.5 max-w-xl text-ink-2">{s.texte}</p>
      {a.formule && <dl className="mt-5 grid gap-x-8 gap-y-4 border-t pt-5 sm:grid-cols-2"><div><dt className="text-sm text-muted">Offre</dt><dd className="font-medium">{OFFRE}</dd></div><div><dt className="text-sm text-muted">Formule</dt><dd className="font-medium">{FORMULES[a.formule].titre}, {prix(a.centimes ?? FORMULES[a.formule].centimes)} {FORMULES[a.formule].parPeriode}</dd></div></dl>}
      {a.suivante && !a.arret && <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t pt-4"><p className="min-w-0 flex-1 basis-64 text-ink-2">Changement prévu le {jour(a.echeance)} : abonnement {FORMULES[a.suivante].titre.toLowerCase()}, {prix(a.aPayer ?? 0)} {FORMULES[a.suivante].parPeriode}.</p>{chef && <Button size="sm" loading={busy} onClick={() => run(garderFormule, "Vous gardez votre formule actuelle.")}>Garder l’abonnement {FORMULES[a.formule!].titre.toLowerCase()}</Button>}</div>}
      {!chef && a.etat !== "offert" && <p className="mt-5 border-t pt-4 text-sm text-muted">L’abonnement est géré par {members.filter((m) => m.role === "proprietaire").map((m) => m.name).join(", ") || "le propriétaire de l’espace"}.</p>}
      {chef && a.etat !== "offert" && <div className="mt-5 flex flex-wrap gap-2 border-t pt-5">
        {(a.etat === "termine" || a.etat === "jamais") && <Button variant="primary" asChild><a href={`/abonnement${a.formule ? `?formule=${a.formule}` : ""}`}>{a.etat === "termine" ? "Reprendre l’abonnement" : "Activer l’essai gratuit"}</a></Button>}
        {impayee && a.etat === "impaye" && <Button variant="primary" asChild><a href={impayee.page!} target="_blank" rel="noreferrer">Payer {prix(impayee.centimes)}<ExternalLink /></a></Button>}
        {vivant && a.arret && <Button variant="primary" loading={busy} onClick={() => run(garderAbonnement, "Votre abonnement continue.")}>Garder mon abonnement</Button>}
        {vivant && <Button disabled={part} onClick={() => portail("carte")}><CreditCard />Changer de carte</Button>}
        {(a.etat === "essai" || a.etat === "actif") && !a.arret && !a.suivante && <Button disabled={part} onClick={() => portail("formule")}><Repeat2 />Changer de formule</Button>}
        {vivant && !a.arret && <Button variant="dangerGhost" loading={busy} onClick={() => void arreter()}>Résilier</Button>}
      </div>}
      {chef && vivant && <p className="mt-3 text-sm text-muted">La carte et la formule se changent sur une page sécurisée de Stripe, qui vous ramène ici.</p>}
    </Panel>
    {facture && <Panel title="Factures" action={<button type="button" disabled={part} onClick={() => portail("coordonnees")} className="text-sm font-medium text-brand-ink hover:underline">Coordonnées de facturation</button>}>
      {erreur ? <div className="flex flex-wrap items-center gap-3 p-4"><p className="text-ink-2">{erreur}</p><Button size="sm" onClick={() => { setErreur(null); void lire(); }}>Réessayer</Button></div>
        : !factures ? <div className="space-y-3 p-4" role="status"><span className="sr-only">Chargement des factures…</span><Skeleton className="h-5" /><Skeleton className="h-5 w-2/3" /></div>
        : factures.length ? <ul className="divide-y">{factures.map((f) => <li key={f.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 sm:gap-x-5"><span className="min-w-28 flex-1"><span className="block font-medium">{jour(f.date)}</span>{f.numero && <span className="block text-sm text-muted">{f.numero}</span>}</span><span className="num font-medium">{prix(f.centimes)}</span><Badge tone={f.etat === "payee" ? "ok" : f.etat === "a_payer" ? "warn" : "neutral"}>{f.etat === "payee" ? "Payée" : f.etat === "a_payer" ? (vivant ? "À payer" : "Impayée") : "Annulée"}</Badge>{f.pdf && <Button size="sm" variant="ghost" className="max-sm:-mr-2.5" asChild><a href={f.pdf} target="_blank" rel="noreferrer" aria-label={`Télécharger la facture du ${jour(f.date)}`}><Download /><span className="max-sm:hidden">PDF</span></a></Button>}</li>)}</ul>
        : <p className="p-4 text-muted">{a.etat === "essai" ? "Aucune facture pendant l’essai. La première apparaîtra ici après votre premier paiement." : "Aucune facture pour l’instant."}</p>}
    </Panel>}
    <p className="text-sm text-muted">Essai, renouvellement, résiliation et conservation des données : tout est dans les <Link href="/conditions" className="font-medium text-brand-ink hover:underline">conditions générales</Link>.</p></>
  );
}
