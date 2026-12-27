export type Option = { value: string; label: string };
const opts = <T extends Record<string, string>>(o: T): Option[] => Object.entries(o).map(([value, label]) => ({ value, label }));
export type Tone = "neutral" | "brand" | "ok" | "warn" | "bad";

export const ROLE = { proprietaire: "Propriétaire", administrateur: "Administrateur", directeur: "Directeur", agent: "Agent", assistant: "Assistant commercial" } as const;
export const ROLE_HELP: Record<string, string> = {
  proprietaire: "Tout, y compris nommer un autre propriétaire et supprimer l’espace.",
  administrateur: "Tout, y compris l’équipe et les réglages de l’espace.",
  directeur: "Tous les dossiers, les étapes, les alertes et les objectifs.",
  agent: "Clients, biens, mandats, visites et transactions.",
  assistant: "Clients, agenda, tâches et documents. Pas de modification des biens, mandats et transactions.",
};
export type Role = keyof typeof ROLE;

export const CONTACT_ROLE = { acheteur: "Acheteur", vendeur: "Vendeur", proprietaire: "Propriétaire", acquereur: "Acquéreur", prospect: "Prospect", partenaire: "Partenaire", autre: "Autre" } as const;
export const CONTACT_STATUS = { nouveau: "Nouveau", actif: "Actif", en_attente: "En attente", inactif: "Inactif" } as const;
export const CONTACT_STATUS_TONE: Record<string, Tone> = { nouveau: "brand", actif: "ok", en_attente: "warn", inactif: "neutral" };
export const SOURCE = ["Recommandation", "Appel entrant", "Passage en agence", "Site de l’agence", "Portail immobilier", "Réseaux sociaux", "Prospection", "Ancien client", "Autre"];

export const PROPERTY_TYPE = { maison: "Maison", appartement: "Appartement", terrain: "Terrain", immeuble: "Immeuble", local_commercial: "Local commercial", parking: "Parking / garage", autre: "Autre" } as const;
export const STATUS_CATEGORY = { amont: "Avant commercialisation", marche: "En vente", engage: "Engagé", clos: "Terminé" } as const;
export const CATEGORY_TONE: Record<string, Tone> = { amont: "neutral", marche: "brand", engage: "warn", clos: "ok" };
export const FEATURES = ["jardin", "terrasse", "balcon", "garage", "parking", "cave", "piscine", "ascenseur", "cheminée", "plain-pied", "vue dégagée", "cuisine équipée", "climatisation", "panneaux solaires", "dépendance", "double vitrage", "combles aménageables", "calme", "lumineux", "proche commodités"];
export const DPE = ["A", "B", "C", "D", "E", "F", "G", "NC"];
export const HEATING = ["Gaz", "Électrique", "Fioul", "Bois / granulés", "Pompe à chaleur", "Réseau de chaleur", "Autre"];

export const MANDATE_TYPE = { exclusif: "Exclusif", semi_exclusif: "Semi-exclusif", simple: "Simple", recherche: "Recherche" } as const;
export const MANDATE_STATUS = { brouillon: "Brouillon", actif: "En cours", vendu: "Vendu", resilie: "Résilié" } as const;
export const ESTIMATION_STATUS = { preparation: "En préparation", validee: "Validée", remise: "Remise au propriétaire" } as const;

export const APPOINTMENT_TYPE = { visite: "Visite", estimation: "Estimation", rdv_vendeur: "Rendez-vous vendeur", rdv_acheteur: "Rendez-vous acheteur", appel: "Appel", reunion: "Réunion", signature: "Signature", autre: "Autre" } as const;
export const APPOINTMENT_STATUS = { planifie: "Planifié", confirme: "Confirmé", termine: "Terminé", annule: "Annulé" } as const;
/** Couleur d'agenda : une teinte par nature de rendez-vous, toujours doublée du libellé. */
export const APPOINTMENT_COLOR: Record<string, { bar: string; bg: string; text: string }> = {
  visite: { bar: "#3478F6", bg: "#EEF4FF", text: "#1B4FB4" }, estimation: { bar: "#7A5AF8", bg: "#F4F3FF", text: "#5925DC" },
  rdv_vendeur: { bar: "#0E9384", bg: "#F0FDF9", text: "#0F6B61" }, rdv_acheteur: { bar: "#0BA5EC", bg: "#F0F9FF", text: "#026AA2" },
  appel: { bar: "#F79009", bg: "#FFFAEB", text: "#B54708" }, reunion: { bar: "#667085", bg: "#F2F4F7", text: "#344054" },
  signature: { bar: "#17B26A", bg: "#ECFDF3", text: "#067647" }, autre: { bar: "#98A2B3", bg: "#F9FAFB", text: "#475467" },
};
export const REMINDER: Option[] = [{ value: "15", label: "15 minutes avant" }, { value: "30", label: "30 minutes avant" }, { value: "60", label: "1 heure avant" }, { value: "120", label: "2 heures avant" }, { value: "1440", label: "La veille" }];

export const VISIT_STATUS = { planifiee: "Planifiée", en_cours: "En cours", terminee: "Terminée", annulee: "Annulée" } as const;
export const VISIT_TONE: Record<string, Tone> = { planifiee: "brand", en_cours: "warn", terminee: "ok", annulee: "neutral" };
export const INTEREST = { fort: "Fort", moyen: "Moyen", faible: "Faible", aucun: "Aucun" } as const;
export const INTEREST_TONE: Record<string, Tone> = { fort: "ok", moyen: "brand", faible: "warn", aucun: "neutral" };
export const POSITIVES = ["jardin", "luminosité", "volumes", "emplacement", "état général", "calme", "vue", "cuisine", "garage", "prix"];
export const NEGATIVES = ["prix", "travaux", "bruit", "emplacement", "surface", "luminosité", "DPE", "pas de garage", "pas d’extérieur", "agencement"];

export const PRIORITY = { urgente: "Urgente", haute: "Haute", normale: "Normale", basse: "Basse" } as const;
export const PRIORITY_TONE: Record<string, Tone> = { urgente: "bad", haute: "warn", normale: "neutral", basse: "neutral" };
export const TASK_KIND = { relance: "Relance", appel: "Appel", email: "Email", document: "Document", autre: "Autre" } as const;
export const TASK_STATUS = { a_faire: "À faire", terminee: "Terminée", annulee: "Annulée" } as const;

export const PARTY_ROLE = { vendeur: "Vendeur", acquereur: "Acquéreur", notaire_vendeur: "Notaire vendeur", notaire_acquereur: "Notaire acquéreur", courtier: "Courtier", autre: "Autre" } as const;
export const DOC_CATEGORY = {
  mandat_signe: "Mandat signé", piece_identite: "Pièce d’identité", titre_propriete: "Titre de propriété", dpe: "DPE", diagnostics: "Diagnostics techniques", taxe_fonciere: "Taxe foncière",
  offre_signee: "Offre d’achat signée", compromis: "Compromis ou promesse", financement: "Attestation de financement", acte: "Acte de vente", copropriete: "Copropriété", photo_plan: "Plan ou photo", estimation: "Estimation", courrier: "Courrier", autre: "Autre",
} as const;
export const CHANNEL = { appel: "Appel", email: "Email", sms: "SMS", courrier: "Courrier", note: "Note" } as const;
export const MARKETING_KIND = { annonce: "Annonce", email: "Email", facebook: "Facebook", instagram: "Instagram" } as const;
export const METRIC = { mandats: "Mandats signés", visites: "Visites réalisées", ventes: "Ventes conclues", honoraires: "Honoraires (€)" } as const;

export const RULES: Record<string, { label: string; help: string; unit: string | null }> = {
  visite_sans_compte_rendu: { label: "Visite sans compte rendu", help: "Une visite est passée et rien n’a été consigné.", unit: "heures après la visite" },
  client_sans_reponse: { label: "Client à recontacter", help: "Aucun échange récent et aucune action prévue.", unit: "jours sans échange" },
  tache_en_retard: { label: "Tâche en retard", help: "L’échéance d’une tâche est dépassée.", unit: "jours de tolérance" },
  mandat_echeance: { label: "Échéance de mandat", help: "Un mandat en cours arrive à son terme, ou l’a dépassé.", unit: "jours avant l’échéance" },
  dossier_sans_action: { label: "Dossier sans prochaine action", help: "Une transaction ouverte n’a ni tâche ni rendez-vous à venir.", unit: null },
  dossier_stagnant: { label: "Dossier immobile", help: "Une transaction n’a pas changé d’étape.", unit: "jours à la même étape" },
  document_manquant: { label: "Document manquant", help: "Un document requis n’est pas rattaché au dossier.", unit: null },
  acheteur_correspondant: { label: "Acheteur correspondant", help: "Un bien mis en vente récemment correspond à une recherche.", unit: "jours depuis la mise en vente" },
};
export const opt = { opts };
export const toOptions = opts;
export const label = (map: Record<string, string>, k: string | null | undefined) => (k ? (map[k] ?? k) : "—");
