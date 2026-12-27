"use client";
import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { FormSheet, type FieldDef } from "../form-sheet";
import { useApp, type AppData } from "../app-context";
import * as S from "@/lib/schemas";
import * as C from "@/lib/constants";
import * as A from "@/lib/actions/records";
import type { Result } from "@/lib/action";
import type { z } from "zod";

type V = Record<string, unknown>;
export type FormKind = "contact" | "criteria" | "property" | "mandate" | "transaction" | "appointment" | "task" | "communication" | "document" | "template";
type Def = { schema: z.ZodType; title: [string, string]; success: [string, string]; submit: (id: string | null, raw: V, o?: { force?: boolean }) => Promise<Result>; fields: (a: AppData, v: V, id: string | null) => FieldDef[]; defaults: (a: AppData) => V; path?: string; label?: string };

const mem = (a: AppData): FieldDef => ({ name: "assigned_to", label: "Responsable", type: "select", options: a.members.map((m) => ({ value: m.id, label: m.id === a.uid ? `${m.name} (moi)` : m.name })), placeholder: "Non attribué", span: 3 });
const has = (v: V, r: string[]) => ((v.roles as string[]) ?? []).some((x) => r.includes(x));
const o = C.toOptions;
const feat = C.FEATURES.map((f) => ({ value: f, label: f }));

const DEFS: Record<FormKind, Def> = {
  contact: {
    schema: S.contactSchema, title: ["Nouveau client", "Modifier le client"], success: ["Fiche client créée", "Fiche client enregistrée"], submit: A.saveContact, path: "/clients", defaults: (a) => ({ status: "nouveau", assigned_to: a.uid, roles: [], property_types: [], cities: [] }),
    fields: (a, _v, id) => [
      { name: "roles", label: "Type de contact", type: "multi", options: o(C.CONTACT_ROLE) },
      { name: "civility", label: "Civilité", type: "select", options: [{ value: "M.", label: "M." }, { value: "Mme", label: "Mme" }], placeholder: "—", span: 2 }, { name: "first_name", label: "Prénom", span: 2 }, { name: "last_name", label: "Nom", span: 2 },
      { name: "phone", label: "Téléphone", type: "tel", span: 3 }, { name: "email", label: "Email", type: "email", span: 3 },
      ...(id ? [] : [{ name: "budget_max", label: "Budget maximum", type: "money", span: 3, show: (v) => has(v, ["acheteur", "acquereur"]) }, { name: "cities", label: "Secteurs recherchés", type: "tags", placeholder: "Besançon, 25…", span: 3, show: (v) => has(v, ["acheteur", "acquereur"]) },
        { name: "property_types", label: "Types de bien recherchés", type: "multi", options: o(C.PROPERTY_TYPE), show: (v) => has(v, ["acheteur", "acquereur"]) }] as FieldDef[]),
      { name: "contact_preference", label: "Préférence de contact", placeholder: "Ex. : après 17 heures" }, { name: "notes", label: "Notes", type: "textarea" },
      { name: "company", label: "Société", more: true, span: 3 }, { name: "phone_alt", label: "Autre téléphone", type: "tel", more: true, span: 3 }, { name: "address", label: "Adresse", more: true }, { name: "postal_code", label: "Code postal", more: true, span: 2 }, { name: "city", label: "Ville", more: true, span: 4 },
      { name: "source", label: "Origine", type: "select", options: C.SOURCE.map((s) => ({ value: s, label: s })), placeholder: "—", more: true, span: 3 }, { name: "status", label: "Statut", type: "select", options: o(C.CONTACT_STATUS), more: true, span: 3 }, { ...mem(a), more: true },
    ],
  },
  criteria: {
    schema: S.criteriaSchema, title: ["Critères de recherche", "Critères de recherche"], success: ["Critères enregistrés", "Critères enregistrés"], submit: (id, raw) => A.saveCriteria(id!, raw), defaults: () => ({ is_active: true, property_types: [], cities: [], must_have: [], nice_to_have: [] }),
    fields: () => [
      { name: "is_active", label: "Recherche active", type: "switch", hint: "Désactivez-la quand le client a trouvé ou met son projet en pause." },
      { name: "budget_min", label: "Budget minimum", type: "money", span: 3 }, { name: "budget_max", label: "Budget maximum", type: "money", span: 3 }, { name: "property_types", label: "Types de bien", type: "multi", options: o(C.PROPERTY_TYPE) },
      { name: "cities", label: "Secteurs", type: "tags", placeholder: "Ville, code postal ou département", hint: "Validez chaque secteur avec Entrée." }, { name: "surface_min", label: "Surface minimum", type: "number", suffix: "m²", span: 3 }, { name: "land_min", label: "Terrain minimum", type: "number", suffix: "m²", span: 3 },
      { name: "rooms_min", label: "Pièces minimum", type: "number", span: 3 }, { name: "bedrooms_min", label: "Chambres minimum", type: "number", span: 3 }, { name: "must_have", label: "Indispensable", type: "multi", options: feat }, { name: "nice_to_have", label: "Souhaité", type: "multi", options: feat }, { name: "criteria_notes", label: "Précisions", type: "textarea" },
    ],
  },
  property: {
    schema: S.propertySchema, title: ["Nouveau bien", "Modifier le bien"], success: ["Bien ajouté au portefeuille", "Bien enregistré"], submit: A.saveProperty, path: "/biens", defaults: (a) => ({ type: "maison", assigned_to: a.uid, status_id: a.statuses[0]?.id, features: [] }),
    fields: (a) => [
      { name: "type", label: "Type de bien", type: "chips", options: o(C.PROPERTY_TYPE) }, { name: "address", label: "Adresse" }, { name: "postal_code", label: "Code postal", span: 2 }, { name: "city", label: "Ville", span: 4 },
      { name: "price", label: "Prix", type: "money", span: 3 }, { name: "surface", label: "Surface habitable", type: "number", suffix: "m²", span: 3 }, { name: "rooms", label: "Pièces", type: "number", span: 2 }, { name: "bedrooms", label: "Chambres", type: "number", span: 2 }, { name: "land_surface", label: "Terrain", type: "number", suffix: "m²", span: 2 },
      { name: "owner_id", label: "Propriétaire", type: "contact" }, { name: "status_id", label: "Statut", type: "select", options: a.statuses.map((s) => ({ value: s.id, label: s.label })), span: 3 }, mem(a),
      { name: "title", label: "Titre", placeholder: "Ex. : Maison familiale avec jardin", more: true }, { name: "features", label: "Caractéristiques", type: "multi", options: feat, more: true }, { name: "dpe", label: "DPE", type: "select", options: C.DPE.map((x) => ({ value: x, label: x === "NC" ? "Non communiqué" : x })), placeholder: "—", more: true, span: 3 }, { name: "ges", label: "GES", type: "select", options: C.DPE.map((x) => ({ value: x, label: x === "NC" ? "Non communiqué" : x })), placeholder: "—", more: true, span: 3 },
      { name: "bathrooms", label: "Salles d’eau", type: "number", more: true, span: 2 }, { name: "floor", label: "Étage", type: "number", more: true, span: 2 }, { name: "year_built", label: "Construction", type: "number", more: true, span: 2 }, { name: "heating", label: "Chauffage", type: "select", options: C.HEATING.map((x) => ({ value: x, label: x })), placeholder: "—", more: true, span: 3 }, { name: "reference", label: "Référence", placeholder: "Automatique", more: true, span: 3 },
      { name: "description", label: "Description", type: "textarea", rows: 5, more: true }, { name: "private_notes", label: "Notes internes", type: "textarea", hint: "Jamais reprises dans les annonces.", more: true },
    ],
  },
  mandate: {
    schema: S.mandateSchema, title: ["Nouveau mandat", "Modifier le mandat"], success: ["Mandat préparé", "Mandat enregistré"], submit: A.saveMandate, path: "/mandats", defaults: (a) => ({ type: "exclusif", assigned_to: a.uid, fee_payer: "vendeur" }),
    fields: (a, v) => { const reg = !!v.number; return [
      { name: "type", label: "Type de mandat", type: reg ? "select" : "chips", options: o(C.MANDATE_TYPE), disabled: reg }, { name: "property_id", label: "Bien", type: "property", disabled: reg, show: (x) => x.type !== "recherche" }, { name: "contact_id", label: "Mandant", type: "contact", disabled: reg },
      { name: "signed_at", label: "Date de signature", type: "date", span: 3, disabled: reg, onSet: (d, set, all) => { if (typeof d === "string" && /^20\d\d-/.test(d) && !all.ends_at) { const [y, m, j] = d.split("-").map(Number); set("ends_at", new Date(Date.UTC(y, m + 2, j)).toISOString().slice(0, 10)); } } }, { name: "ends_at", label: "Échéance", type: "date", span: 3, hint: reg ? undefined : "Proposée à 3 mois, modifiable." },
      { name: "price", label: "Prix du mandat", type: "money", span: 3 }, { name: "fee_payer", label: "Honoraires à la charge de", type: "select", options: [{ value: "vendeur", label: "Vendeur" }, { value: "acquereur", label: "Acquéreur" }], placeholder: "—", span: 3 },
      { name: "fee_percent", label: "Honoraires", type: "number", suffix: "%", span: 3, onSet: (p, set, all) => { const n = S.parseAmount(p), b = S.parseAmount(all.price); if (typeof n === "number" && typeof b === "number" && n > 0 && b > 0) set("fee_amount", Math.round((b * n) / 100).toLocaleString("fr-FR")); } }, { name: "fee_amount", label: "Soit", type: "money", span: 3 },
      { name: "off_premises", label: "Signé hors agence", type: "switch", hint: "Ouvre au mandant un délai de rétractation de 14 jours." }, { ...mem(a), more: true }, { name: "notes", label: "Notes", type: "textarea", more: true },
    ]; },
  },
  transaction: {
    schema: S.transactionSchema, title: ["Nouveau dossier", "Modifier le dossier"], success: ["Dossier ouvert", "Dossier enregistré"], submit: A.saveTransaction, path: "/transactions", defaults: (a) => ({ stage_id: a.stages[0]?.id, assigned_to: a.uid }),
    fields: (a, _v, id) => [
      { name: "property_id", label: "Bien", type: "property" }, { name: "title", label: "Nom du dossier", placeholder: "Automatique d’après le bien" }, { name: "stage_id", label: "Étape", type: "select", options: a.stages.map((s) => ({ value: s.id, label: s.label })), span: 3 }, mem(a),
      ...(id ? [] : [{ name: "seller_id", label: "Vendeur", type: "contact", span: 3 }, { name: "buyer_id", label: "Acquéreur", type: "contact", span: 3 }] as FieldDef[]),
      { name: "price", label: "Prix", type: "money", span: 3 }, { name: "fee_amount", label: "Honoraires", type: "money", span: 3 },
      { name: "offer_amount", label: "Montant de l’offre", type: "money", span: 3, more: true }, { name: "offer_date", label: "Date de l’offre", type: "date", span: 3, more: true }, { name: "compromis_date", label: "Compromis", type: "date", span: 3, more: true }, { name: "loan_deadline", label: "Fin des conditions suspensives", type: "date", span: 3, more: true }, { name: "deed_date", label: "Acte définitif", type: "date", span: 3, more: true },
      { name: "mandate_id", label: "Mandat", type: "mandate", span: 3, more: true }, { name: "lost_reason", label: "Motif si sans suite", more: true }, { name: "notes", label: "Notes", type: "textarea", more: true },
    ],
  },
  appointment: {
    schema: S.appointmentSchema, title: ["Nouveau rendez-vous", "Modifier le rendez-vous"], success: ["Rendez-vous ajouté à l’agenda", "Rendez-vous enregistré"], submit: A.saveAppointment, defaults: (a) => ({ type: "rdv_acheteur", date: a.today, start: "", duration: "60", assigned_to: a.uid, reminder_minutes: "30" }),
    fields: (a) => [
      { name: "type", label: "Nature", type: "chips", options: o(C.APPOINTMENT_TYPE) }, { name: "date", label: "Date", type: "date", span: 2 }, { name: "start", label: "Heure", type: "time", span: 2 }, { name: "duration", label: "Durée", type: "select", options: [15, 30, 45, 60, 90, 120, 180, 240].map((d) => ({ value: String(d), label: d < 60 ? `${d} min` : `${Math.floor(d / 60)} h${d % 60 ? ` ${d % 60}` : ""}` })), span: 2 },
      { name: "property_id", label: "Bien", type: "property" }, { name: "contact_id", label: "Client", type: "contact" }, { name: "location", label: "Lieu", placeholder: "Adresse du bien, agence, notaire…" }, { name: "notes", label: "Notes", type: "textarea" },
      { name: "title", label: "Titre", placeholder: "Automatique", more: true }, { ...mem(a), more: true }, { name: "reminder_minutes", label: "Rappel", type: "select", options: C.REMINDER, placeholder: "Aucun", span: 3, more: true }, { name: "transaction_id", label: "Dossier", type: "transaction", more: true },
    ],
  },
  task: {
    schema: S.taskSchema, title: ["Nouvelle tâche", "Modifier la tâche"], success: ["Tâche ajoutée", "Tâche enregistrée"], submit: A.saveTask, defaults: (a) => ({ kind: "relance", priority: "normale", due_date: a.today, assigned_to: a.uid }),
    fields: (a) => [
      { name: "title", label: "À faire", placeholder: "Ex. : Rappeler M. Dupont", autoFocus: true }, { name: "kind", label: "Nature", type: "chips", options: o(C.TASK_KIND) }, { name: "due_date", label: "Échéance", type: "date", span: 3 }, { name: "due_time", label: "Heure", type: "time", span: 3 },
      { name: "priority", label: "Priorité", type: "chips", options: o(C.PRIORITY) }, { name: "contact_id", label: "Client", type: "contact" }, { name: "property_id", label: "Bien", type: "property", more: true }, { name: "transaction_id", label: "Dossier", type: "transaction", more: true }, { ...mem(a), more: true, span: 6 }, { name: "description", label: "Détails", type: "textarea", more: true },
    ],
  },
  communication: {
    schema: S.communicationSchema, title: ["Consigner un échange", ""], success: ["Ajouté à l’historique", ""], submit: A.addCommunication, defaults: () => ({ channel: "appel", direction: "sortant" }),
    fields: () => [
      { name: "channel", label: "Nature", type: "chips", options: o(C.CHANNEL) }, { name: "direction", label: "Sens", type: "chips", options: [{ value: "sortant", label: "J’ai contacté" }, { value: "entrant", label: "On m’a contacté" }], show: (v) => v.channel !== "note" }, { name: "contact_id", label: "Client", type: "contact" },
      { name: "body", label: "Résumé", type: "textarea", rows: 5, autoFocus: true }, { name: "subject", label: "Objet", more: true }, { name: "property_id", label: "Bien concerné", type: "property", more: true }, { name: "occurred_date", label: "Date", type: "date", hint: "Aujourd’hui par défaut.", span: 3, more: true }, { name: "occurred_time", label: "Heure", type: "time", span: 3, more: true },
    ],
  },
  document: {
    schema: S.documentSchema, title: ["", "Modifier le document"], success: ["", "Document enregistré"], submit: A.updateDocument, defaults: () => ({}),
    fields: () => [{ name: "name", label: "Nom" }, { name: "category", label: "Catégorie", type: "select", options: o(C.DOC_CATEGORY), span: 3 }, { name: "visibility", label: "Visible par", type: "select", options: [{ value: "organisation", label: "Toute l’équipe" }, { value: "restreint", label: "La direction et moi" }], span: 3 }, { name: "contact_id", label: "Client", type: "contact" }, { name: "property_id", label: "Bien", type: "property" }, { name: "mandate_id", label: "Mandat", type: "mandate" }, { name: "transaction_id", label: "Dossier", type: "transaction" }],
  },
  template: {
    schema: S.templateSchema, title: ["Nouveau modèle", "Modifier le modèle"], success: ["Modèle créé", "Modèle enregistré"], submit: A.saveTemplate, defaults: () => ({}),
    fields: () => [{ name: "name", label: "Nom du modèle" }, { name: "subject", label: "Objet" }, { name: "body", label: "Message", type: "textarea", rows: 12, hint: "Champs remplis automatiquement : {{civilite}}, {{nom}}, {{prenom}}, {{bien}}, {{agent}}, {{agence}}." }],
  },
};

type Opts = { stay?: boolean; title?: string; submit?: (raw: V) => Promise<Result> };
type Req = { kind: FormKind; id: string | null; values?: V } & Opts;
const FormsCtx = createContext<{ create: (k: FormKind, values?: V, o?: Opts) => void; edit: (k: FormKind, id: string, values: V) => void }>({ create: () => {}, edit: () => {} });
export const useForms = () => useContext(FormsCtx);

export function FormsProvider({ children }: { children: React.ReactNode }) {
  const app = useApp(); const router = useRouter(); const [req, setReq] = useState<Req | null>(null); const [n, setN] = useState(0);
  const ferme = !app.acces.ouvert; // la base refuserait l'écriture : on le dit avant que la personne ait rempli le formulaire
  const open = useCallback((r: Req) => { if (ferme) { toast.error("Votre espace est en lecture seule.", { description: "Vous pouvez consulter et exporter vos données, mais plus les modifier." }); return; } setN((x) => x + 1); setReq(r); }, [ferme]);
  const api = useMemo(() => ({ create: (kind: FormKind, values?: V, x?: Opts) => open({ kind, id: null, values, ...x }), edit: (kind: FormKind, id: string, values: V) => open({ kind, id, values }) }), [open]);
  const d = req && DEFS[req.kind]; const vals = useMemo(() => (req && d ? { ...(req.id ? {} : d.defaults(app)), ...Object.fromEntries(Object.entries(req.values ?? {}).filter(([, v]) => v !== undefined)) } : {}), [req, d, app]);
  return (
    <FormsCtx.Provider value={api}>{children}
      {req && d && <FormSheet key={n} open onClose={() => setReq(null)} title={req.title ?? d.title[req.id ? 1 : 0]} submitLabel={req.id || req.submit ? "Enregistrer" : req.kind === "communication" ? "Consigner" : "Créer"} schema={d.schema} fields={d.fields(app, vals, req.id)} defaults={vals} success={d.success[req.id ? 1 : 0]} submit={(raw, x) => (req.submit ? req.submit(raw) : d.submit(req.id, raw, x))}
        onDone={(r) => { setReq(null); if (!req.id && d.path && r.id && !req.stay) router.push(`${d.path}/${r.id}`); else router.refresh(); }} />}
    </FormsCtx.Provider>
  );
}
