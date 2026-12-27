/* Données de démonstration, entièrement fictives : noms inventés, emails en exemple.com,
   téléphones dans les plages réservées à la fiction par l'Arcep.
   Refuse de s'exécuter ailleurs que sur une base locale, pour ne jamais les mélanger à la production. */
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

if (existsSync(".env.local")) for (const l of readFileSync(".env.local", "utf8").split("\n")) { const m = l.match(/^([A-Z_]+)=("?)(.*?)\2\s*$/); if (m) process.env[m[1]] ??= m[3]; }
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
if (!/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(url)) { console.error("Arrêt : la démonstration ne s’installe que sur une base Supabase locale."); process.exit(1); }
const opt = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(url, process.env.SUPABASE_SECRET_KEY, opt), pub = () => createClient(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, opt);
const password = process.env.DEMO_PASSWORD ?? randomBytes(9).toString("base64url");
const ok = ({ data, error }) => { if (error) throw new Error(error.message); return data; };

const paris = (d) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(d);
const day = (n) => paris(new Date(Date.now() + n * 864e5));
const at = (n, h) => { const [H, M = "00"] = h.split(":"); const guess = new Date(`${day(n)}T${H.padStart(2, "0")}:${M}:00Z`); const off = +new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", hourCycle: "h23" }).format(guess) - guess.getUTCHours(); return new Date(guess.getTime() - ((off + 24) % 24) * 36e5); };

const PEOPLE = [["camille.demo@example.com", "Camille", "Rousselin", "Direction", "proprietaire"], ["alix.demo@example.com", "Alix", "Morvan", "Négociation", "agent"], ["sacha.demo@example.com", "Sacha", "Teillard", "Assistance commerciale", "assistant"]];
const old = ok(await admin.auth.admin.listUsers({ perPage: 1000 })).users.filter((u) => PEOPLE.some((p) => p[0] === u.email));
// Une démonstration précédente est remplacée : seuls ses comptes et les espaces dont ils sont les uniques membres.
if (old.length) {
  const mine = ok(await admin.from("organization_members").select("organization_id, user_id, role").in("user_id", old.map((u) => u.id)));
  for (const o of new Set(mine.map((m) => m.organization_id))) {
    const all = ok(await admin.from("organization_members").select("user_id, role").eq("organization_id", o)); if (!all.every((x) => old.some((u) => u.id === x.user_id))) throw new Error("Un compte extérieur à la démonstration est membre de l’espace précédent : retirez-le depuis Équipe avant de relancer.");
    const boss = old.find((u) => all.some((x) => x.user_id === u.id && x.role === "proprietaire")); ok(await admin.auth.admin.updateUserById(boss.id, { password }));
    const c = pub(); ok(await c.auth.signInWithPassword({ email: boss.email, password })); ok(await c.rpc("delete_organization", { p_org: o }));
  }
  for (const u of old) ok(await admin.auth.admin.deleteUser(u.id));
}
const uid = []; for (const [email, first_name, last_name] of PEOPLE) uid.push(ok(await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { first_name, last_name } })).user.id);
const db = pub(); ok(await db.auth.signInWithPassword({ email: PEOPLE[0][0], password }));
const org = ok(await db.rpc("create_organization", { p_name: "Agence du Plateau (démonstration)" })); const O = { organization_id: org };
ok(await admin.from("subscriptions").insert({ ...O, offered: true, access_until: "infinity" })); // espace de démonstration : ouvert sans abonnement
for (let i = 0; i < 3; i++) { if (i) ok(await admin.from("organization_members").insert({ ...O, user_id: uid[i], role: PEOPLE[i][4] })); ok(await admin.from("profiles").update({ active_organization_id: org, job_title: PEOPLE[i][3], phone: `+3363998010${i}` }).eq("id", uid[i])); }
ok(await db.from("organizations").update({ address: "12 rue du Marché-Fictif", postal_code: "25800", city: "Valdahon", phone: "+33353010100", email: "contact@example.com" }).eq("id", org));
const [camille, alix] = uid; const ins = async (t, rows) => ok(await db.from(t).insert(rows.map((r) => ({ ...O, ...r })), { defaultToNull: false }).select("id")).map((r) => r.id);
const st = Object.fromEntries(ok(await db.from("property_statuses").select("id, label").eq("organization_id", org)).map((x) => [x.label, x.id])), stage = Object.fromEntries(ok(await db.from("pipeline_stages").select("id, label").eq("organization_id", org)).map((x) => [x.label, x.id]));

// Clients
const P = [
  ["M.", "Jean", "Dupont", ["acheteur"], "Valdahon", "actif", "0639980110", { budget_max: 190000, property_types: ["maison"], cities: ["Valdahon", "Vercel-Villedieu-le-Camp"], surface_min: 90, bedrooms_min: 3, must_have: ["jardin"] }, null],
  ["Mme", "Hélène", "Carminati", ["vendeur", "proprietaire"], "Vercel-Villedieu-le-Camp", "actif", "0639980111", null, "après 17 heures"],
  ["M.", "Yanis", "Belkhodja", ["acheteur"], "Besançon", "actif", "0639980112", { budget_max: 265000, property_types: ["maison"], cities: ["Vercel-Villedieu-le-Camp", "Valdahon"], surface_min: 110, bedrooms_min: 3, must_have: ["garage"] }, "par SMS"],
  ["Mme", "Odile", "Ferrandier", ["vendeur", "proprietaire"], "Valdahon", "actif", "0639980113", null, null],
  ["Mme", "Nour", "Vasseur", ["acheteur"], "Pontarlier", "nouveau", "0639980114", { budget_min: 120000, budget_max: 175000, property_types: ["appartement"], cities: ["Pontarlier", "Besançon"], surface_min: 60 }, null],
  ["M.", "Basile", "Quérouet", ["proprietaire", "vendeur"], "Pontarlier", "actif", "0639980115", null, null],
  ["Mme", "Inès", "Lombardet", ["acquereur"], "Ornans", "actif", "0639980116", { budget_max: 320000, property_types: ["maison"], cities: ["Ornans"], surface_min: 120 }, null],
  ["M.", "Théo", "Aubrespin", ["proprietaire", "vendeur"], "Ornans", "actif", "0639980117", null, null],
  ["Mme", "Maud", "Sauvestre", ["prospect"], "Besançon", "en_attente", "0639980118", null, null],
  ["", "", "", ["partenaire"], "Besançon", "actif", "0353010120", null, null, "Étude notariale Fictive & Associés"],
];
const C = await ins("contacts", P.map(([civility, first_name, last_name, , city, status, phone, , contact_preference, company], i) => ({ civility: civility || null, first_name, last_name, company: company ?? null, city, status, phone: `+33${phone.slice(1)}`, email: last_name ? `${first_name}.${last_name}@example.com`.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase() : "etude@example.com", contact_preference, assigned_to: i % 3 === 2 ? alix : camille, source: ["Site de l’agence", "Recommandation", "Vitrine", "Portail d’annonces"][i % 4] })));
ok(await db.from("contact_roles").insert(P.flatMap((p, i) => p[3].map((role) => ({ ...O, contact_id: C[i], role }))))); ok(await db.from("buyer_criteria").insert(P.flatMap((p, i) => (p[7] ? [{ ...O, contact_id: C[i], ...p[7] }] : [])), { defaultToNull: false }));
const [dupont, carminati, belkhodja, ferrandier, vasseur, querouet, lombardet, aubrespin, sauvestre, notaire] = C;

// Biens
const B = await ins("properties", [
  { reference: "2026-001", title: "Maison de village avec jardin", type: "maison", city: "Valdahon", postal_code: "25800", address: "8 rue des Exemples", price: 185000, surface: 104, land_surface: 420, rooms: 5, bedrooms: 3, bathrooms: 1, year_built: 1974, heating: "Gaz", dpe: "D", ges: "D", features: ["jardin", "garage"], owner_id: ferrandier, status_id: st["Commercialisation"], description: "Maison de 1974 sur sous-sol, trois chambres, séjour de 28 m² ouvert sur le jardin." },
  { reference: "2026-002", title: "Maison familiale", type: "maison", city: "Vercel-Villedieu-le-Camp", postal_code: "25530", address: "3 chemin de l’Imaginaire", price: 240000, surface: 128, land_surface: 760, rooms: 6, bedrooms: 4, bathrooms: 2, year_built: 1998, heating: "Bois / granulés", dpe: "C", ges: "B", features: ["jardin", "garage", "terrasse"], owner_id: carminati, status_id: st["Commercialisation"] },
  { reference: "2026-003", title: "Appartement en centre-ville", type: "appartement", city: "Pontarlier", postal_code: "25300", address: "21 place de la Fiction", price: 152000, surface: 68, rooms: 3, bedrooms: 2, bathrooms: 1, floor: 2, heating: "Réseau de chaleur", dpe: "C", ges: "C", features: ["balcon", "cave"], owner_id: querouet, status_id: st["Commercialisation"] },
  { reference: "2026-004", title: "Maison en pierre au bord de l’eau", type: "maison", city: "Ornans", postal_code: "25290", address: "5 quai Inventé", price: 312000, surface: 142, rooms: 6, bedrooms: 4, bathrooms: 2, year_built: 1890, heating: "Pompe à chaleur", dpe: "D", ges: "B", features: ["terrasse"], owner_id: aubrespin, status_id: st["Compromis"] },
  { reference: "2026-005", title: "Terrain à bâtir", type: "terrain", city: "Valdahon", postal_code: "25800", land_surface: 910, price: null, owner_id: ferrandier, status_id: st["À estimer"] },
].map((x, i) => ({ ...x, assigned_to: i === 2 ? alix : camille })));
const [valdahon, vercel, pontarlier, ornans, terrain] = B;

// Mandats : inscrits un par un, le numéro du registre vient de la base
for (const m of [{ type: "exclusif", property_id: valdahon, contact_id: ferrandier, signed_at: day(-70), ends_at: day(20), price: 185000, fee_percent: 5, fee_payer: "vendeur" }, { type: "simple", property_id: vercel, contact_id: carminati, signed_at: day(-40), ends_at: day(140), price: 240000, fee_percent: 4.5, fee_payer: "acquereur" }, { type: "exclusif", property_id: ornans, contact_id: aubrespin, signed_at: day(-110), ends_at: day(70), price: 312000, fee_percent: 4, fee_payer: "vendeur" }]) { const [id] = await ins("mandates", [{ ...m, status: "brouillon", assigned_to: camille }]); ok(await db.from("mandates").update({ status: "actif" }).eq("id", id)); }
await ins("mandates", [{ type: "simple", property_id: pontarlier, contact_id: querouet, status: "brouillon", price: 152000, fee_percent: 5, fee_payer: "vendeur", assigned_to: alix }]);

// Transactions
const [t1, t2] = await ins("transactions", [
  { title: "Vente maison Ornans", stage_id: stage["Conditions suspensives"], property_id: ornans, price: 312000, offer_amount: 305000, fee_amount: 12200, offer_date: day(-38), compromis_date: day(-21), loan_deadline: day(9), deed_date: day(52), assigned_to: camille },
  { title: "Offre Belkhodja, maison Vercel", stage_id: stage["Négociation"], property_id: vercel, price: 240000, offer_amount: 228000, offer_date: day(-3), assigned_to: camille },
]); ok(await db.from("transaction_parties").insert([[t1, aubrespin, "vendeur"], [t1, lombardet, "acquereur"], [t1, notaire, "notaire_vendeur"], [t2, carminati, "vendeur"], [t2, belkhodja, "acquereur"]].map(([transaction_id, contact_id, role]) => ({ ...O, transaction_id, contact_id, role }))));

// Agenda et visites
const appt = (n, h, min, type, title, x = {}) => ({ type, title, starts_at: at(n, h).toISOString(), ends_at: new Date(at(n, h).getTime() + min * 6e4).toISOString(), assigned_to: camille, reminder_minutes: 30, ...x });
const A = await ins("appointments", [
  appt(-6, "14", 45, "visite", "Visite Yanis Belkhodja, maison Vercel", { contact_id: belkhodja, property_id: vercel }), appt(0, "10", 60, "visite", "Visite Jean Dupont, maison Valdahon", { contact_id: dupont, property_id: valdahon }), appt(0, "15:30", 30, "appel", "Point avec Odile Ferrandier", { contact_id: ferrandier }),
  appt(1, "9:30", 60, "estimation", "Estimation du terrain, Valdahon", { contact_id: ferrandier, property_id: terrain }), appt(1, "14", 45, "visite", "Visite Yanis Belkhodja, maison Valdahon", { contact_id: belkhodja, property_id: valdahon }), appt(2, "11", 45, "visite", "Visite Nour Vasseur, appartement Pontarlier", { contact_id: vasseur, property_id: pontarlier, assigned_to: alix }), appt(3, "16", 60, "rdv_vendeur", "Point mandat, Hélène Carminati", { contact_id: carminati, property_id: vercel }), appt(9, "10", 90, "signature", "Levée des conditions suspensives", { transaction_id: t1, contact_id: lombardet }),
]); const [v0] = ok(await db.from("visits").select("id").eq("appointment_id", A[0]));
await ins("visit_reports", [{ visit_id: v0.id, interest: "fort", positives: ["jardin", "luminosité"], negatives: ["prix"], comments: "Souhaite faire chiffrer l’isolation des combles.", next_action: "Attendre l’offre", source: "manuel" }]);

// Tâches et échanges
await ins("tasks", [["Relancer Maud Sauvestre", "relance", "haute", -2, { contact_id: sauvestre }], ["Demander le DPE définitif, maison Vercel", "document", "normale", 0, { property_id: vercel, contact_id: carminati }], ["Répondre à l’offre Belkhodja", "appel", "urgente", 0, { transaction_id: t2, contact_id: belkhodja }], ["Préparer l’avis de valeur du terrain", "autre", "normale", 1, { property_id: terrain }], ["Vérifier l’accord de prêt Lombardet", "relance", "haute", 4, { transaction_id: t1, contact_id: lombardet }], ["Faire signer le mandat Quérouet", "document", "normale", 2, { contact_id: querouet, assigned_to: alix }]].map(([title, kind, priority, n, x]) => ({ title, kind, priority, due_date: day(n), assigned_to: camille, ...x })));
await ins("communications", [[belkhodja, "appel", "entrant", "Propose 228 000 €, financement validé par sa banque.", -3], [carminati, "appel", "sortant", "Informée de l’offre. Souhaite réfléchir jusqu’à la fin de semaine.", -2], [sauvestre, "email", "entrant", "Demande une estimation de l’appartement de ses parents.", -24], [dupont, "appel", "sortant", "Confirme la visite.", -1], [vasseur, "email", "entrant", "Cherche un trois-pièces avec balcon.", -4]].map(([contact_id, channel, direction, body, n]) => ({ contact_id, channel, direction, body, occurred_at: at(n, "11").toISOString() })));
ok(await db.from("objectives").insert([["visites", 12], ["mandats", 4], ["ventes", 2]].map(([metric, target]) => ({ ...O, user_id: null, month: `${day(0).slice(0, 7)}-01`, metric, target }))));
console.log(`Espace de démonstration prêt.\nConnexion : ${PEOPLE.map((p) => p[0]).join(", ")}\nMot de passe : ${password}`);
