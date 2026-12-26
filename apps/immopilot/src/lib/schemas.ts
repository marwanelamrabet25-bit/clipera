import { z } from "zod";
import fr from "zod/v4/locales/fr.js";
import * as C from "./constants.ts";
z.config(fr()); // tout message non prévu ci-dessous reste en français

// Schémas partagés : formulaires (navigateur), actions serveur et propositions de l'assistant passent par la même validation.
const blank = (v: unknown) => (typeof v === "string" && v.trim() === "" ? null : v);
const keys = <T extends Record<string, string>>(o: T) => Object.keys(o) as [keyof T & string, ...(keyof T & string)[]];
export const parseAmount = (v: unknown) => {
  if (v == null || typeof v === "number") return v;
  const s = String(v).replace(/[\s\u00a0\u202f€]|m²|%/g, "").replace(",", ".");
  return s === "" ? null : Number(s);
};
const text = (max = 200) => z.preprocess(blank, z.string().trim().max(max, `${max} caractères au maximum`).nullish().transform((v) => v ?? null));
const required = (msg: string, max = 200) => z.preprocess((v) => v ?? "", z.string().trim().min(1, msg).max(max, `${max} caractères au maximum`));
const number = (max: number, int = true) => z.preprocess(parseAmount, (int ? z.number({ error: "Nombre attendu" }).int("Nombre entier attendu") : z.number({ error: "Nombre attendu" })).min(0, "Valeur négative impossible").max(max, "Valeur trop élevée").nullish().transform((v) => v ?? null));
const money = z.preprocess((v) => { const n = parseAmount(v); return typeof n === "number" ? Math.round(n) : n; }, z.number({ error: "Montant attendu" }).min(0, "Montant négatif impossible").max(999_999_999, "Montant trop élevé").nullish().transform((v) => v ?? null));
const id = z.preprocess(blank, z.guid("Sélection invalide").nullish().transform((v) => v ?? null));
const requiredId = (msg: string) => z.preprocess((v) => v ?? "", z.guid(msg));
const isDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && new Date(`${v}T12:00:00Z`).toISOString().startsWith(v);
const safeDate = (v: string) => { try { return isDate(v); } catch { return false; } };
const date = z.preprocess(blank, z.string().refine(safeDate, "Date invalide").nullish().transform((v) => v ?? null));
const requiredDate = (msg: string) => z.preprocess((v) => v ?? "", z.string().min(1, msg).refine(safeDate, "Date invalide"));
const hour = z.preprocess((v) => { const b = blank(v); return typeof b === "string" ? b.slice(0, 5) : b; }, z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Heure invalide").nullish().transform((v) => v ?? null));
const requiredHour = (msg: string) => z.preprocess((v) => (typeof v === "string" ? v.slice(0, 5) : ""), z.string().min(1, msg).regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Heure invalide"));
const oneOf = <T extends Record<string, string>>(o: T) => z.enum(keys(o), { error: "Choisissez une option" });
const optOneOf = <T extends Record<string, string>>(o: T) => z.preprocess(blank, z.enum(keys(o)).nullish().transform((v) => v ?? null));
const list = (max = 60) => z.array(z.string().trim().min(1).max(max)).max(40).nullish().transform((v) => [...new Set(v ?? [])]);
const email = z.preprocess((v) => { const b = blank(v); return typeof b === "string" ? b.trim().toLowerCase() : b; }, z.email("Adresse email invalide").max(200).nullish().transform((v) => v ?? null));
const phone = z.preprocess(blank, z.string().trim().max(30).refine((v) => v.replace(/\D/g, "").length >= 6, "Numéro trop court").nullish().transform((v) => v ?? null));

// ───────── Compte ─────────
export const passwordRule = z.string().min(8, "8 caractères au minimum").max(72, "72 caractères au maximum");
export const signInSchema = z.object({ email: z.email("Adresse email invalide"), password: z.string().min(1, "Saisissez votre mot de passe") });
export const signUpSchema = z.object({ first_name: required("Indiquez votre prénom", 80), last_name: required("Indiquez votre nom", 80), email: z.preprocess((v) => String(v ?? "").trim().toLowerCase(), z.email("Adresse email invalide")), password: passwordRule, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Les deux mots de passe sont différents" });
export const changePasswordSchema = z.object({ current: z.string().min(1, "Saisissez votre mot de passe actuel"), password: passwordRule, confirm: z.string() }).refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Les deux mots de passe sont différents" });
export const newPasswordSchema = z.object({ password: passwordRule, confirm: z.string() }).refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Les deux mots de passe sont différents" });

// ───────── CRM ─────────
export const criteriaShape = {
  budget_min: money, budget_max: money, property_types: z.array(oneOf(C.PROPERTY_TYPE)).nullish().transform((v) => v ?? []), cities: list(),
  surface_min: number(100_000, false), rooms_min: number(100), bedrooms_min: number(100), land_min: number(10_000_000), must_have: list(), nice_to_have: list(),
};
export const criteriaSchema = z.object({ ...criteriaShape, criteria_notes: text(2000), is_active: z.boolean().nullish().transform((v) => v ?? true) })
  .refine((v) => !v.budget_min || !v.budget_max || v.budget_min <= v.budget_max, { path: ["budget_max"], message: "Inférieur au budget minimum" });
export const contactSchema = z.object({
  civility: z.preprocess(blank, z.enum(["M.", "Mme"]).nullish().transform((v) => v ?? null)), first_name: text(80), last_name: text(80), company: text(120), roles: z.array(oneOf(C.CONTACT_ROLE)).nullish().transform((v) => v ?? []),
  email, phone, phone_alt: phone, address: text(), postal_code: text(10), city: text(80), source: text(80), status: oneOf(C.CONTACT_STATUS).nullish().transform((v) => v ?? "nouveau"),
  assigned_to: id, notes: text(5000), contact_preference: text(200), budget_max: money, property_types: criteriaShape.property_types, cities: list(),
}).refine((v) => v.first_name || v.last_name || v.company, { path: ["last_name"], message: "Indiquez un nom ou une société" });

export const communicationSchema = z.object({ contact_id: requiredId("Choisissez un client"), property_id: id, channel: oneOf(C.CHANNEL), direction: z.enum(["entrant", "sortant", "interne"]).nullish().transform((v) => v ?? "sortant"), subject: text(), body: text(10_000), occurred_date: date, occurred_time: hour })
  .refine((v) => v.subject || v.body, { path: ["body"], message: "Écrivez quelques mots" });

// ───────── Biens, estimations, mandats ─────────
export const propertySchema = z.object({
  title: text(120), type: oneOf(C.PROPERTY_TYPE), reference: text(30), status_id: id, address: text(), postal_code: z.preprocess(blank, z.string().trim().regex(/^\d{5}$/, "5 chiffres attendus").nullish().transform((v) => v ?? null)), city: required("Indiquez la ville", 80),
  price: money, surface: number(100_000, false), land_surface: number(10_000_000), rooms: number(200), bedrooms: number(200), bathrooms: number(100), floor: z.preprocess(parseAmount, z.number().int().min(-10).max(200).nullish().transform((v) => v ?? null)),
  year_built: z.preprocess(parseAmount, z.number().int().min(1000, "Année invalide").max(2100, "Année invalide").nullish().transform((v) => v ?? null)), heating: text(60),
  dpe: z.preprocess(blank, z.enum(["A", "B", "C", "D", "E", "F", "G", "NC"]).nullish().transform((v) => v ?? null)), ges: z.preprocess(blank, z.enum(["A", "B", "C", "D", "E", "F", "G", "NC"]).nullish().transform((v) => v ?? null)),
  features: list(), description: text(10_000), private_notes: text(5000), owner_id: id, assigned_to: id,
});
export const comparableSchema = z.object({ label: required("Décrivez la référence", 160), surface: number(100_000, false), price: money, sold_on: date, source: text(120) });
export const estimationSchema = z.object({
  property_id: requiredId("Choisissez un bien"), assigned_to: id, comparables: z.array(comparableSchema).max(20).nullish().transform((v) => v ?? []), strengths: text(3000), weaknesses: text(3000), notes: text(3000), price_low: money, price_high: money, price_advised: money,
}).refine((v) => !v.price_low || !v.price_high || v.price_low <= v.price_high, { path: ["price_high"], message: "Inférieur à la fourchette basse" });
export const mandateSchema = z.object({
  type: oneOf(C.MANDATE_TYPE), property_id: id, contact_id: requiredId("Choisissez le mandant"), assigned_to: id, signed_at: date, ends_at: date, price: money, fee_percent: number(100, false), fee_amount: money, fee_payer: z.preprocess(blank, z.enum(["vendeur", "acquereur"]).nullish().transform((v) => v ?? null)),
  off_premises: z.boolean().nullish().transform((v) => v ?? false), notes: text(3000),
}).refine((v) => v.type === "recherche" || v.property_id, { path: ["property_id"], message: "Choisissez le bien concerné" })
  .refine((v) => !v.signed_at || !v.ends_at || v.ends_at > v.signed_at, { path: ["ends_at"], message: "Doit suivre la signature" });

// ───────── Transactions ─────────
export const partySchema = z.object({ contact_id: requiredId("Choisissez une personne"), role: oneOf(C.PARTY_ROLE) });
export const transactionSchema = z.object({
  title: text(160), stage_id: requiredId("Choisissez une étape"), property_id: id, mandate_id: id, assigned_to: id, price: money, offer_amount: money, fee_amount: money, offer_date: date, compromis_date: date, loan_deadline: date, deed_date: date, lost_reason: text(500), notes: text(5000), buyer_id: id, seller_id: id,
});

// ───────── Agenda, visites, tâches ─────────
export const appointmentSchema = z.object({
  type: oneOf(C.APPOINTMENT_TYPE), title: text(160), date: requiredDate("Choisissez une date"), start: requiredHour("Indiquez l’heure"), duration: z.preprocess((v) => (v == null || v === "" ? 60 : Number(v)), z.number().int().min(5, "5 minutes au minimum").max(1440, "Une journée au maximum")),
  location: text(), notes: text(5000), assigned_to: id, contact_id: id, property_id: id, transaction_id: id, reminder_minutes: z.preprocess((v) => (v === "" || v == null ? null : Number(v)), z.number().int().min(0).max(10080).nullable()),
}).refine((v) => v.type !== "visite" || v.property_id, { path: ["property_id"], message: "Choisissez le bien à visiter" });
export const visitReportSchema = z.object({ visit_id: requiredId("Visite introuvable"), interest: optOneOf(C.INTEREST), positives: list(120), negatives: list(120), questions: text(3000), comments: text(10_000), next_action: text(500), source: z.enum(["manuel", "vocal", "assistant"]).nullish().transform((v) => v ?? "manuel") })
  .refine((v) => v.interest || v.positives.length || v.negatives.length || v.comments || v.questions, { path: ["comments"], message: "Indiquez au moins un élément" });
export const taskSchema = z.object({ title: required("Donnez un titre à la tâche"), description: text(5000), kind: oneOf(C.TASK_KIND).nullish().transform((v) => v ?? "autre"), priority: oneOf(C.PRIORITY).nullish().transform((v) => v ?? "normale"), due_date: date, due_time: hour, assigned_to: id, contact_id: id, property_id: id, transaction_id: id, mandate_id: id });

// ───────── Documents, marketing, réglages ─────────
export const documentSchema = z.object({ name: required("Donnez un nom au document"), category: oneOf(C.DOC_CATEGORY), visibility: z.enum(["organisation", "restreint"]).nullish().transform((v) => v ?? "organisation"), contact_id: id, property_id: id, mandate_id: id, transaction_id: id });
export const marketingSchema = z.object({ property_id: requiredId("Choisissez un bien"), kind: oneOf(C.MARKETING_KIND), title: text(200), body: required("Le texte est vide", 10_000), origin: z.enum(["manuel", "modele", "ia"]).nullish().transform((v) => v ?? "manuel") });
export const templateSchema = z.object({ name: required("Donnez un nom au modèle", 80), subject: text(), body: required("Le message est vide", 5000) });
export const organizationSchema = z.object({ name: required("Donnez un nom à l’espace", 120), siret: z.preprocess((v) => { const b = blank(v); return typeof b === "string" ? b.replace(/\s/g, "") : b; }, z.string().regex(/^\d{14}$/, "14 chiffres attendus").nullish().transform((v) => v ?? null)), professional_card: text(60), address: text(), postal_code: text(10), city: text(80), phone, email, website: text() });
export const profileSchema = z.object({ first_name: required("Indiquez votre prénom", 80), last_name: required("Indiquez votre nom", 80), phone, job_title: text(80) });
export const invitationSchema = z.object({ email: z.preprocess((v) => String(v ?? "").trim().toLowerCase(), z.email("Adresse email invalide")), role: z.enum(["administrateur", "directeur", "agent", "assistant"]) });
export const objectiveSchema = z.object({ user_id: id, month: z.string().regex(/^\d{4}-\d{2}-01$/), metric: oneOf(C.METRIC), target: z.preprocess(parseAmount, z.number({ error: "Nombre attendu" }).positive("Doit être positif").max(999_999_999)) });
