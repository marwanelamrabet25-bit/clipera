/* Faux Stripe, sur cette machine, pour tester tout l'abonnement sans réseau et sans argent.
   Il garde un état, refuse les demandes que Stripe refuserait, et signe ses messages avec la vraie méthode de Stripe.
   Il ne remplace pas un essai avec les clés de test de Stripe : voir docs/MISE_EN_SERVICE.md. */
import { createServer } from "node:http"; import Stripe from "stripe";
const J = 86400; const S = () => Math.floor(Date.now() / 1000); let n = 0; const id = (p) => `${p}_${Date.now().toString(36)}${(++n).toString(36).padStart(3, "0")}`;
export const SECRET_MESSAGES = "whsec_local_pilot_immo"; const PRIX = [["mensuel", 1990, "month"], ["annuel", 14990, "year"]].map(([k, unit_amount, interval]) => ({ id: `price_${k}`, object: "price", active: true, lookup_key: `pilot_immo_${k}`, unit_amount, currency: "eur", recurring: { interval, interval_count: 1 }, product: "prod_pilot" }));
const faux = new Stripe("sk_test_local");

/** a[b][0][c]=d → objet */
function lire(texte) { const o = {}; for (const [k, v] of new URLSearchParams(texte)) { const c = k.replace(/\]/g, "").split("["); let x = o; c.forEach((p, i) => { if (i === c.length - 1) { if (p === "") (Array.isArray(x) ? x : []).push(v); else x[p] = v; } else x = x[p] ??= {}; }); } return o; }
class Refus extends Error { constructor(m, status = 400, code) { super(m); this.status = status; this.code = code; } }
const suivant = (debut, interval) => { const d = new Date(debut * 1000); if (interval === "year") d.setUTCFullYear(d.getUTCFullYear() + 1); else d.setUTCMonth(d.getUTCMonth() + 1); return Math.floor(d / 1000); };

export async function demarrer({ port = 12111, app = "http://127.0.0.1:3100", /** Compte Stripe neuf : ni prix, ni portail. */ vide = false } = {}) {
  const e = { clients: new Map(), sessions: new Map(), abonnements: new Map(), factures: new Map(), cles: new Map(), portails: [], calendriers: new Map(), produits: new Map(), prix: vide ? [] : structuredClone(PRIX), configurations: vide ? [] : [{ id: "bpc_pilot", object: "billing_portal.configuration", active: true, metadata: { app: "pilot-immo" } }], receptions: vide ? [] : [{ id: "we_pilot", object: "webhook_endpoint", status: "enabled", url: "http://127.0.0.1:3100/api/stripe/webhook", enabled_events: [], metadata: { app: "pilot-immo" } }], /** Clé donnée au prochain point de réception créé, à la place de la bonne. */ autreCle: null, demandes: [], messages: [], silencieux: false, /** Stripe en panne pour tous, ou pour un seul client. */ panne: false, panneDe: null };
  const trouve = (m, k, quoi) => m.get(k) ?? (() => { throw new Refus(`No such ${quoi}: '${k}'`, 404, "resource_missing"); })();
  const message = async (type, object, extra = {}) => { const m = { id: extra.id ?? id("evt"), object: "event", api_version: "2026-12-16.endive", created: S(), livemode: false, pending_webhooks: 1, request: null, type, data: { object } }; const corps = JSON.stringify(m); const r = await fetch(`${app}/api/stripe/webhook`, { method: "POST", body: corps, headers: { "content-type": "application/json", "stripe-signature": faux.webhooks.generateTestHeaderString({ payload: corps, secret: extra.secret ?? SECRET_MESSAGES }) } }); e.messages.push({ type, status: r.status, id: m.id }); return r.status; };
  const annonce = (type, o) => { if (!e.silencieux) setTimeout(() => void message(type, structuredClone(o)).catch(() => {}), 40); };
  const facture = (a, total, x = {}) => { const f = { id: id("in"), object: "invoice", customer: a.customer, number: `PILOT-${String(e.factures.size + 1).padStart(4, "0")}`, status: "paid", currency: "eur", total, amount_due: total, amount_paid: total, created: S(), status_transitions: { finalized_at: S() }, invoice_pdf: "https://pay.stripe.com/invoice/local/pdf", hosted_invoice_url: "https://invoice.stripe.com/i/local", next_payment_attempt: null, parent: { type: "subscription_details", subscription_details: { subscription: a.id, metadata: a.metadata } }, ...x }; e.factures.set(f.id, f); return f; };
  const finir = (a, reason, extra = {}) => { Object.assign(a, { status: "canceled", ended_at: S(), canceled_at: a.canceled_at ?? S(), cancellation_details: { ...a.cancellation_details, reason, ...extra } }); annonce("customer.subscription.deleted", a); return a; };

  const routes = {
    "POST /v1/customers": (b) => { const c = { id: id("cus"), object: "customer", livemode: false, created: S(), ...b }; e.clients.set(c.id, c); return c; },
    "POST /v1/customers/:id": (b, k) => Object.assign(trouve(e.clients, k, "customer"), b),
    "GET /v1/prices": (q) => liste(e.prix.filter((p) => p.active).filter((p) => !q.lookup_keys || Object.values(q.lookup_keys).includes(p.lookup_key))),
    "GET /v1/checkout/sessions": (q) => liste([...e.sessions.values()].filter((s) => s.customer === q.customer && (!q.status || s.status === q.status))),
    "GET /v1/checkout/sessions/:id": (_q, k) => trouve(e.sessions, k, "checkout.session"),
    "POST /v1/checkout/sessions": (b) => {
      if (b.ui_mode === "elements") for (const k of ["success_url", "cancel_url", "custom_text", "custom_fields", "branding_settings", "after_expiration", "submit_type", "origin_context"]) if (k in b) throw new Refus(`You can not pass \`${k}\` when \`ui_mode\` is \`elements\`.`);
      for (const k of ["payment_method_types", "trial_period_days"]) if (k in b) throw new Refus(`Received unknown parameter: ${k}`);
      trouve(e.clients, b.customer, "customer"); const p = e.prix.find((x) => x.id === b.line_items?.[0]?.price); if (!p) throw new Refus("No such price"); if (!b.return_url?.includes("{CHECKOUT_SESSION_ID}")) throw new Refus("return_url");
      const x = +b.expires_at - S(); if (!(x >= 1800 - 5 && x <= J)) throw new Refus("The `expires_at` timestamp must be at least 30 minutes and at most 24 hours from Checkout Session creation."); const t = b.subscription_data?.trial_end; if (t && +t - S() < 2 * J) throw new Refus("The `trial_end` date has to be at least 2 days in the future.");
      const k = id("cs_test"); const s = { id: k, object: "checkout.session", livemode: false, status: "open", payment_status: "unpaid", mode: b.mode, ui_mode: b.ui_mode, customer: b.customer, metadata: b.metadata ?? {}, client_reference_id: b.client_reference_id, client_secret: `${k}_secret_${id("x")}`, expires_at: +b.expires_at, subscription: null, _demande: b }; e.sessions.set(k, s); return s; },
    "POST /v1/checkout/sessions/:id/expire": (_b, k) => { const s = trouve(e.sessions, k, "checkout.session"); if (s.status !== "open") throw new Refus("Only Checkout Sessions with a status in [\"open\"] can be expired."); s.status = "expired"; return s; },
    "GET /v1/subscriptions": (q) => liste([...e.abonnements.values()].filter((a) => a.customer === q.customer && (q.status === "all" || a.status !== "canceled")).sort((a, b) => b.created - a.created).map((a) => ({ ...a, schedule: a.schedule && Object.values(q.expand ?? {}).includes("data.schedule") ? e.calendriers.get(a.schedule) : a.schedule }))),
    "GET /v1/subscriptions/:id": (_q, k) => trouve(e.abonnements, k, "subscription"),
    "POST /v1/subscriptions/:id": (b, k) => {
      const a = trouve(e.abonnements, k, "subscription"); if (a.status === "canceled") throw new Refus("A canceled subscription can only update its cancellation_details and metadata."); if ("cancel_at" in b && "cancel_at_period_end" in b) throw new Refus("You may only specify one of these parameters: cancel_at, cancel_at_period_end."); if (a.schedule) throw new Refus(`The subscription is managed by the subscription schedule \`${a.schedule}\`, and updating any cancelation behavior directly is not allowed. Please update the schedule instead.`);
      if (b.trial_end === "now") { queueMicrotask(() => void outils.echeance(a, { refuse: a._carte === "4000000000000341" })); return a; } if (b.trial_end) { if (+b.trial_end < S()) throw new Refus("The `trial_end` date has to be in the future."); a.trial_end = +b.trial_end; a.items.data[0].current_period_end = +b.trial_end; }
      if (b.cancel_at_period_end === "true") Object.assign(a, { cancel_at_period_end: true, cancel_at: a.items.data[0].current_period_end, canceled_at: S(), cancellation_details: { ...a.cancellation_details, reason: "cancellation_requested" } });
      if (b.cancel_at_period_end === "false" || b.cancel_at === "") Object.assign(a, { cancel_at_period_end: false, cancel_at: null, canceled_at: null, cancellation_details: { comment: null, feedback: null, reason: null } }); annonce("customer.subscription.updated", a); return a; },
    "DELETE /v1/subscriptions/:id": (b, k) => finir(trouve(e.abonnements, k, "subscription"), "cancellation_requested", b.cancellation_details ?? {}),
    "GET /v1/invoices": (q) => liste([...e.factures.values()].filter((f) => f.customer === q.customer && (!q.status || f.status === q.status)).reverse()),
    "POST /v1/invoices/:id/void": (_b, k) => { const f = trouve(e.factures, k, "invoice"); if (f.status !== "open") throw new Refus("You can only pass in open invoices."); f.status = "void"; f.next_payment_attempt = null; return f; },
    "POST /v1/subscription_schedules/:id/release": (_b, k) => { const c = trouve(e.calendriers, k, "subscription_schedule"); if (c.status !== "active") throw new Refus("You cannot release a subscription schedule that is currently in the `released` status."); c.status = "released"; for (const a of e.abonnements.values()) if (a.schedule === k) { a.schedule = null; annonce("customer.subscription.updated", a); } return c; },
    "GET /v1/products/:id": (_q, k) => trouve(e.produits, k, "product"),
    "POST /v1/products": (b) => { if (e.produits.has(b.id)) throw new Refus("Product already exists.", 400, "resource_already_exists"); const p = { id: b.id ?? id("prod"), object: "product", active: true, ...b }; e.produits.set(p.id, p); return p; },
    "POST /v1/products/:id": (b, k) => Object.assign(trouve(e.produits, k, "product"), b, { active: b.active !== "false" }),
    "POST /v1/prices": (b) => { trouve(e.produits, b.product, "product"); const v = e.prix.find((p) => p.lookup_key === b.lookup_key); if (v) { if (b.transfer_lookup_key !== "true") throw new Refus("lookup_key"); v.lookup_key = null; } const p = { id: id("price"), object: "price", active: true, ...b, unit_amount: +b.unit_amount, recurring: { interval_count: 1, ...b.recurring } }; e.prix.push(p); return p; },
    "POST /v1/billing_portal/configurations": (b) => { const c = { id: id("bpc"), object: "billing_portal.configuration", active: true, ...b }; e.configurations.push(c); return c; },
    "POST /v1/billing_portal/configurations/:id": (b, k) => Object.assign(e.configurations.find((c) => c.id === k), b),
    "GET /v1/webhook_endpoints": () => liste(e.receptions.map(({ secret: _s, ...w }) => w)),
    "POST /v1/webhook_endpoints": (b) => { const w = { id: id("we"), object: "webhook_endpoint", status: "enabled", ...b, enabled_events: Object.values(b.enabled_events), secret: e.autreCle ?? SECRET_MESSAGES }; e.autreCle = null; e.receptions.push(w); return w; },
    "POST /v1/webhook_endpoints/:id": (b, k) => Object.assign(e.receptions.find((w) => w.id === k), b.enabled_events ? { enabled_events: Object.values(b.enabled_events) } : {}, b.metadata ? { metadata: b.metadata } : {}, { status: b.disabled === "true" ? "disabled" : "enabled" }),
    "DELETE /v1/webhook_endpoints/:id": (_b, k) => { e.receptions = e.receptions.filter((w) => w.id !== k); return { id: k, object: "webhook_endpoint", deleted: true }; },
    "GET /v1/billing_portal/configurations": () => liste(e.configurations),
    "POST /v1/billing_portal/sessions": (b) => { trouve(e.clients, b.customer, "customer"); e.portails.push(b); return { id: id("bps"), object: "billing_portal.session", url: `https://billing.stripe.com/p/session/local?flux=${b.flow_data?.type ?? "accueil"}` }; },
  };
  const liste = (data) => ({ object: "list", data, has_more: false, url: "/v1" });
  const serveur = createServer(async (req, res) => {
    const u = new URL(req.url, "http://x"); let t = ""; for await (const c of req) t += c; const rendre = (o, status = 200) => { res.writeHead(status, { "content-type": "application/json", "request-id": id("req") }); res.end(JSON.stringify(o)); };
    try {
      if (!/^Bearer sk_test_/.test(req.headers.authorization ?? "")) throw new Refus("Invalid API Key provided", 401); if (e.panne || (e.panneDe && (u.search + t).includes(e.panneDe))) throw new Refus("Panne simulée", 500);
      const m = u.pathname.split("/").filter(Boolean); const cle = Object.keys(routes).find((r) => { const [v, c] = r.split(" "); const w = c.split("/").filter(Boolean); return v === req.method && w.length === m.length && w.every((x, i) => x[0] === ":" || x === m[i]); }); if (!cle) throw new Refus(`Unrecognized request URL (${req.method}: ${u.pathname})`, 404);
      const b = lire(req.method === "GET" || !t ? u.search.slice(1) : t); const param = m[cle.split(" ")[1].split("/").filter(Boolean).findIndex((x) => x[0] === ":")]; e.demandes.push({ route: cle, b, param });
      const i = req.headers["idempotency-key"]; if (i && !i.startsWith("stripe-node-retry") && e.cles.has(i)) { const c = e.cles.get(i); if (c.t !== t) throw new Refus("Keys for idempotent requests can only be used with the same parameters they were first used with."); return rendre(c.r); }
      const r = routes[cle](b, param); if (i) e.cles.set(i, { t, r }); rendre(r);
    } catch (x) { rendre({ error: { type: x.status === 401 ? "authentication_error" : "invalid_request_error", message: x.message, code: x.code } }, x.status ?? 500); if (!(x instanceof Refus)) console.error(x); }
  });
  await new Promise((ok, ko) => serveur.once("error", ko).listen(port, "127.0.0.1", ok));

  /** Ce que Stripe fait quand la carte est acceptée : l'abonnement naît, avec son essai s'il y en a un. */
  const confirmer = (k, numero) => {
    const s = trouve(e.sessions, k, "checkout.session"); if (s.status !== "open") return { erreur: "Cette session a expiré." }; const c = String(numero ?? "").replace(/\s/g, ""); if (c.length < 16) return { erreur: "Votre numéro de carte est incomplet." }; if (c === "4000000000000002") return { erreur: "Votre carte a été refusée." };
    const b = s._demande, p = e.prix.find((x) => x.id === b.line_items[0].price), fin = b.subscription_data.trial_end ? +b.subscription_data.trial_end : null, debut = S();
    const a = { id: id("sub"), object: "subscription", livemode: false, created: debut, customer: s.customer, status: fin ? "trialing" : "active", _carte: c, metadata: b.subscription_data.metadata ?? {}, trial_start: fin ? debut : null, trial_end: fin, cancel_at: null, cancel_at_period_end: false, canceled_at: null, ended_at: null, schedule: null, cancellation_details: { comment: null, feedback: null, reason: null }, items: { object: "list", data: [{ id: id("si"), price: p, quantity: 1, current_period_start: debut, current_period_end: fin ?? suivant(debut, p.recurring.interval) }] } };
    e.abonnements.set(a.id, a); Object.assign(s, { status: "complete", payment_status: fin ? "no_payment_required" : "paid", subscription: a.id }); const f = facture(a, fin ? 0 : p.unit_amount);
    annonce("customer.subscription.created", a); annonce("checkout.session.completed", s); annonce("invoice.paid", f); return { session: s, abonnement: a };
  };
  const outils = {
    e, message, confirmer, async arreter() { serveur.closeAllConnections?.(); await new Promise((r) => serveur.close(r)); },
    /** L'abonnement d'un espace. */ de: (org) => [...e.abonnements.values()].filter((a) => a.metadata.organization_id === org).at(-1),
    /** Rapproche la fin de l'essai, sans rien débiter. */ async rapprocher(a, jours) { const t = S() + Math.round(jours * J); a.trial_end = t; a.items.data[0].current_period_end = t; if (a.cancel_at) a.cancel_at = t; return message("customer.subscription.trial_will_end", a); },
    /** L'échéance arrive : Stripe débite, ou arrête l'abonnement s'il a été résilié. */
    async echeance(a, { refuse } = {}) {
      const i = a.items.data[0]; if (a.cancel_at) { finir(a, "cancellation_requested"); return null; } i.current_period_start = S(); i.current_period_end = suivant(S(), i.price.recurring.interval); if (a.trial_end > S()) a.trial_end = S();
      const m = i.price.unit_amount; a.status = refuse ? "past_due" : "active"; const f = facture(a, m, refuse ? { status: "open", amount_paid: 0, next_payment_attempt: S() + 3 * J } : {}); await message("customer.subscription.updated", a); await message(refuse ? "invoice.payment_failed" : "invoice.paid", f); return f; },
    /** Ce que fait la page de Stripe quand le client change de formule : tout de suite vers l'annuel, à la fin de l'année payée vers le mensuel. */
    async changer(a, formule) {
      const i = a.items.data[0], p = e.prix.find((x) => x.lookup_key === `pilot_immo_${formule}`); if (a.status === "trialing") i.price = p;
      else if (formule === "annuel") { const f = facture(a, p.unit_amount - i.price.unit_amount); Object.assign(i, { price: p, current_period_start: S(), current_period_end: suivant(S(), "year") }); await message("invoice.paid", f); }
      else { const c = { id: id("sub_sched"), object: "subscription_schedule", status: "active", phases: [{ start_date: i.current_period_start, end_date: i.current_period_end, items: [{ price: i.price.id, quantity: 1 }] }, { start_date: i.current_period_end, end_date: i.current_period_end + 30 * J, items: [{ price: p.id, quantity: 1 }] }] }; e.calendriers.set(c.id, c); a.schedule = c.id; }
      return message("customer.subscription.updated", a); },
    /** Une nouvelle tentative aboutit. */ async regler(a, f) { Object.assign(f, { status: "paid", amount_paid: f.total, next_payment_attempt: null }); a.status = "active"; await message("invoice.paid", f); await message("customer.subscription.updated", a); },
    /** Toutes les tentatives ont échoué. */ async abandonner(a) { Object.assign(a, { status: "canceled", ended_at: S(), canceled_at: S(), cancellation_details: { ...a.cancellation_details, reason: "payment_failed" } }); return message("customer.subscription.deleted", a); },
  };
  return outils;
}

/** Dans le navigateur : remplace le script de Stripe par un champ de carte ordinaire, avec la même interface. */
const NAVIGATEUR = `(() => { window.Stripe = function (cle, options) { window.__stripe = { cle, options };
  const champ = (l, nom, x) => '<label style="display:block;font:500 13.5px sans-serif;margin:0 0 16px">' + l + '<input name="' + nom + '" ' + (x || '') + ' style="display:block;width:100%;height:46px;margin-top:6px;border:1px solid #d6dae1;border-radius:8px;padding:0 12px;font:16px sans-serif"></label>';
  return { elements() {}, createToken() {}, createPaymentMethod() {}, confirmCardPayment() {}, _registerWrapper() {}, registerAppInfo() {},
    initCheckoutElementsSdk(o) { const id = o.clientSecret.split('_secret_')[0]; let zone; const ecoute = {}; window.__stripe.apparence = o.elementsOptions; const session = () => ({ id, livemode: false, status: { type: 'open' }, canConfirm: true });
      const element = { on(n, f) { ecoute[n] = f; if (n === 'ready' && zone) setTimeout(f, 30); return element; }, off() { return element; }, update() {}, unmount() {}, destroy() { if (zone) zone.innerHTML = ''; }, mount(z) { zone = z; z.innerHTML = '<div data-stripe-local>' + champ('Numéro de carte', 'numero', 'inputmode="numeric" placeholder="1234 1234 1234 1234"') + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:16px">' + champ("Date d’expiration", 'date', 'placeholder="MM / AA"') + champ('Code de sécurité', 'code', 'placeholder="CVC"') + '</div></div>'; setTimeout(() => ecoute.ready && ecoute.ready(), 60); } };
      return { on() {}, changeAppearance() {}, loadFonts() {}, getPaymentElement: () => element, createPaymentElement(x) { window.__stripe.champ = x; return element; },
        loadActions: async () => ({ type: 'success', actions: { getSession: session, confirm: async (a) => { window.__stripe.confirme = a; const r = await (await fetch('https://api.stripe.com/v1/local/confirm', { method: 'POST', body: JSON.stringify({ id, numero: zone.querySelector('[name=numero]').value }) })).json(); return r.erreur ? { type: 'error', error: { code: 'paymentFailed', message: r.erreur, paymentFailed: { declineCode: null } } } : { type: 'success', session: session() }; } } }) }; } }; };
  window.Stripe.version = 'endive'; })();`;
/** Aucune page de test ne sort de cette machine : tout ce qui vise Stripe est intercepté. */
export async function brancher(contexte, stripe) {
  await contexte.route(/^https:\/\/([\w-]+\.)*stripe\.com\//, async (r) => { const u = new URL(r.request().url());
    if (u.hostname === "js.stripe.com") return r.fulfill({ contentType: "text/javascript", body: NAVIGATEUR });
    if (u.pathname === "/v1/local/confirm") { if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" } }); const { id: k, numero } = r.request().postDataJSON(); const x = stripe.confirmer(k, numero); return r.fulfill({ json: x.erreur ? { erreur: x.erreur } : { ok: true }, headers: { "access-control-allow-origin": "*" } }); }
    if (u.hostname === "billing.stripe.com") return r.fulfill({ contentType: "text/html", body: `<title>Portail</title><p id="flux">${u.searchParams.get("flux")}</p>` }); return r.abort(); });
}
