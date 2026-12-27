import test from "node:test";
import assert from "node:assert/strict";
import { acces, aRelire, aVenir, choisir, emailsDus, finEssai, joursAvant, ligne, type Ligne } from "../../src/lib/abonnement/etat.ts";
import { email, type ModeleEmail } from "../../src/lib/abonnement/emails.ts";
import { jour, jourCourt } from "../../src/lib/dates.ts";
import { ECONOMIE, montant, prix } from "../../src/content/offre.ts";

const T = Date.parse("2027-03-10T10:00:00Z"), J = 864e5, s = (jours: number) => Math.floor((T + jours * J) / 1000), iso = (jours: number) => new Date(s(jours) * 1000).toISOString();
type Abo = Parameters<typeof ligne>[0];
/** Un abonnement tel que Stripe le renvoie, réduit à ce que l'application lit. */
const abo = (x: Record<string, unknown> = {}, periode: [number, number] = [0, 30], annuel = false) => ({ id: "sub_1", status: "trialing", created: s(0), customer: "cus_1", livemode: false, metadata: { app: "pilot-immo", user_id: "u" }, trial_end: s(30), cancel_at: null, cancel_at_period_end: false, canceled_at: null, ended_at: null, schedule: null,
  items: { data: [{ price: { id: annuel ? "p_an" : "p_mois", unit_amount: annuel ? 14990 : 1990, recurring: { interval: annuel ? "year" : "month" } }, current_period_start: s(periode[0]), current_period_end: s(periode[1]) }] }, ...x }) as unknown as Abo;
const lue = (l: Ligne) => ({ ...l, offered: false });

test("essai : trente jours pleins, même si la carte arrive à la dernière minute du formulaire", () => {
  const fin = finEssai(T) * 1000; assert.ok(fin - (T + 60 * 6e4) >= 30 * J); assert.ok(fin - T < 31 * J);
  assert.equal(jour("2027-01-31T23:30:00Z").replace(/\s/g, " "), "1er février 2027", "la date affichée est celle de Paris"); assert.equal(jourCourt("2027-07-14T10:00:00Z").replace(/\s/g, " "), "14 juillet");
});

test("tarifs : les montants affichés et l'économie annuelle", () => {
  assert.equal(prix(1990).replace(/\s/g, " "), "19,90 €"); assert.equal(montant("annuel").replace(/\s/g, " "), "149,90 € par an"); assert.equal(ECONOMIE, 8890); assert.equal(prix(0).replace(/\s/g, " "), "0 €");
});

test("accès : jusqu'à quand l'espace reste ouvert, selon l'état chez Stripe", () => {
  const jusqua = (x: Record<string, unknown>, p?: [number, number]) => ligne(abo(x, p)).access_until;
  assert.equal(jusqua({}), iso(33), "essai : trois jours de marge après l'échéance"); assert.equal(jusqua({ status: "active", trial_end: null }), iso(33));
  assert.equal(jusqua({ cancel_at_period_end: true }), iso(30), "résilié : jusqu'à la date annoncée, ni plus ni moins"); assert.equal(jusqua({ status: "active", cancel_at: s(20) }), iso(20));
  assert.equal(jusqua({ status: "past_due" }), iso(30), "paiement refusé : trente jours au plus"); assert.equal(jusqua({ status: "canceled", ended_at: s(4) }), iso(4)); assert.equal(jusqua({ status: "unpaid" }, [2, 32]), iso(2)); assert.equal(jusqua({ status: "incomplete" }), null);
});

test("accès : ce que l'application en fait", () => {
  const de = (x: Record<string, unknown>, quand = T, p?: [number, number]) => { const a = acces(lue(ligne(abo(x, p))), quand); return [a.etat, a.ouvert]; };
  assert.deepEqual(de({}), ["essai", true]); assert.deepEqual(de({}, T + 34 * J), ["essai", false], "sans nouvelle de Stripe, l'accès ne dure pas indéfiniment"); assert.deepEqual(de({ status: "active" }), ["actif", true]);
  assert.deepEqual(de({ status: "past_due" }), ["impaye", true]); assert.deepEqual(de({ status: "past_due" }, T + 31 * J), ["impaye", false]); assert.deepEqual(de({ status: "canceled", ended_at: s(-1) }), ["termine", false]);
  assert.deepEqual([acces(null).etat, acces(null).ouvert], ["jamais", false]); assert.deepEqual([acces({ ...lue(ligne(abo({ status: "canceled" }))), offered: true }).etat, acces({ ...lue(ligne(abo())), offered: true }).ouvert], ["offert", true]);
  const l = { status: "active", period_end: iso(-1), synced_at: iso(-2) }; assert.equal(aRelire(l, T), true); assert.equal(aRelire({ ...l, synced_at: new Date(T - 6e4).toISOString() }, T), false); assert.equal(aRelire({ ...l, status: "canceled" }, T), false);
});

test("choix de l'abonnement : le vivant d'abord, jamais celui d'un autre produit", () => {
  const vieux = abo({ id: "vieux", status: "canceled", created: s(-90) }), recent = abo({ id: "recent", status: "canceled", created: s(-10) }), vivant = abo({ id: "vivant", status: "active", created: s(-50) }), rate = abo({ id: "rate", status: "incomplete_expired", created: s(0) }), autre = abo({ id: "autre", status: "active", metadata: {} });
  assert.equal(choisir([recent, vieux, vivant, rate, autre])?.id, "vivant"); assert.equal(choisir([vieux, recent, rate, autre])?.id, "recent"); assert.equal(choisir([rate, autre]), null);
});

test("changement de formule prévu : le prochain montant est celui de la nouvelle formule", () => {
  const phases = (prix: string) => ({ schedule: { phases: [{ start_date: s(0), end_date: s(30), items: [{ price: "p_an" }] }, { start_date: s(30), end_date: s(60), items: [{ price: prix }] }] } });
  const l = ligne(abo({ status: "active", ...phases("p_mois") }, [0, 30], true)); assert.deepEqual([l.plan, l.next_plan, l.amount_cents], ["annuel", "mensuel", 14990]); assert.deepEqual(aVenir(l), { formule: "mensuel", centimes: 1990 }); assert.equal(acces(lue(l), T).aPayer, 1990);
  assert.equal(ligne(abo({ status: "active", ...phases("p_an") }, [0, 30], true)).next_plan, null); assert.equal(ligne(abo({ status: "active", schedule: "sub_sched_1" }, [0, 30], true)).next_plan, null); assert.deepEqual(aVenir(ligne(abo())), { formule: "mensuel", centimes: 1990 });
});

test("emails dus : chacun au bon moment", () => {
  const du = (x: Record<string, unknown>, quand = T, avant: { cancel_at: string | null; canceled_at: string | null; stripe_subscription_id: string | null } | null = null, annuel = false, p?: [number, number]) => emailsDus(ligne(abo(x, p, annuel)), avant, quand).map((e) => e.modele);
  assert.deepEqual(du({}), ["essai"]); const cles = (jour: number) => emailsDus(ligne(abo({})), null, T + jour * J).map((e) => e.cle.split(":")[0]); assert.deepEqual(cles(21.9), ["essai"], "plus de huit jours avant : rien"); assert.deepEqual(cles(22), ["essai", "rappel-semaine"]); assert.deepEqual(cles(26), ["essai", "rappel-semaine"], "un passage manqué se rattrape"); assert.deepEqual(cles(27), ["essai", "rappel"]); assert.deepEqual(cles(29), ["essai", "rappel"]);
  for (let h = 0; h < 24; h++) for (const m of [0, 59]) { const passages = Array.from({ length: 31 }, (_, j) => T + j * J - h * 36e5 + m * 6e4); const envoi = (cle: string) => passages.find((q) => emailsDus(ligne(abo({})), null, q).some((e) => e.cle.startsWith(cle)))!; const reste = (T + 30 * J - envoi("rappel-semaine")) / J; assert.ok(reste >= 7 && reste <= 8.05, `Visa : ${reste} jours avant`); }
  assert.deepEqual(du({ cancel_at_period_end: true, canceled_at: s(1) }, T + 28 * J), ["essai", "resiliation"], "résilié : pas de rappel de prélèvement"); assert.deepEqual(du({}, T, { cancel_at: iso(30), canceled_at: iso(1), stripe_subscription_id: "sub_1" }), ["essai", "maintien"]); assert.deepEqual(du({}, T, { cancel_at: iso(30), canceled_at: iso(1), stripe_subscription_id: "sub_0" }), ["essai"]);
  assert.deepEqual(du({ status: "active", trial_end: s(-1) }), [], "premier paiement passé : la facture suffit"); assert.deepEqual(du({ status: "active", trial_end: null }), ["abonne"]); assert.deepEqual(du({ status: "active", trial_end: s(-300) }, T, null, true, [-335, 30]), ["renouvellement"]); assert.deepEqual(du({ status: "active", trial_end: s(-300) }, T, null, true, [-300, 65]), []); assert.deepEqual(du({ status: "active", trial_end: s(-300) }), [], "mensuel : pas d'email chaque mois");
  assert.deepEqual(du({ status: "canceled", ended_at: s(0) }), ["fin"]); assert.equal(new Set(emailsDus(ligne(abo({}, [0, 30])), null, T + 28 * J).map((e) => e.cle)).size, 2);
  const rappel = (annuel: boolean) => emailsDus(ligne(abo({}, [0, 30], annuel)), null, T + 28 * J).find((e) => e.modele === "rappel")!.cle; assert.notEqual(rappel(true), rappel(false), "formule changée après le rappel : le nouveau montant est annoncé"); assert.equal(rappel(true), rappel(true));
  assert.equal(joursAvant("2027-03-28T00:30:00Z", Date.parse("2027-03-27T23:30:00Z")), 0, "jours comptés à Paris"); assert.equal(joursAvant("2027-03-29T08:00:00Z", Date.parse("2027-03-26T22:00:00Z")), 3, "même le jour du changement d'heure");
});

test("emails : montants, dates et mode d'arrêt exacts, texte propre, nom d'agence neutralisé", () => {
  const contexte = { espace: "Agence <script>alert(1)</script> & Fils", site: "https://exemple.test", maintenant: T + 27 * J }; const plat = (t: string) => t.replace(/\s/g, " ");
  const tous: ModeleEmail[] = ["essai", "rappel", "abonne", "renouvellement", "resiliation", "maintien", "fin", "echec", "suppression"];
  for (const annuel of [false, true]) for (const m of tous) { const l = ligne(abo({ cancel_at: s(30) }, [0, 30], annuel)); const e = email(m, { ...contexte, ligne: l, echec: { centimes: 1990, prochaine: iso(3) }, paiementRefuse: annuel }); for (const t of [e.sujet, e.text, e.html]) { assert.doesNotMatch(t, /undefined|null|NaN|Invalid|\[object/, m); assert.doesNotMatch(t, /—/, m); } assert.doesNotMatch(e.html, /<script/, m); assert.ok(e.sujet.length <= 78, `${m} : objet de ${e.sujet.length} caractères`); assert.match(e.html, /lang="fr"/); }
  const r = email("rappel", { ...contexte, ligne: ligne(abo({}, [0, 30], true)) }); assert.match(plat(r.sujet), /9 avril : 149,90 € seront prélevés/); for (const x of [/dans trois jours/, /9 avril 2027/, /149,90 €/, /en un seul paiement/, /Annuel/, /Paramètres, rubrique Abonnement, puis « Résilier »/, /Rien ne sera prélevé/, /https:\/\/exemple\.test\/parametres\?section=abonnement/]) assert.match(plat(r.text), x);
  const l = ligne(abo({ status: "active", schedule: { phases: [{ start_date: s(30), end_date: s(60), items: [{ price: "p_mois" }] }] } }, [0, 30], true)); assert.match(plat(email("renouvellement", { ...contexte, ligne: l }).text), /passe en formule mensuelle : 19,90 € seront prélevés sur votre carte, puis chaque mois/);
});
