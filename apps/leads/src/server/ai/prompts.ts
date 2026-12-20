import "server-only";
import { z } from "zod";
import { CATEGORIES } from "@/domain/categories/catalog";
import { factsToPrompt, type CompanyFacts } from "@/domain/messages/facts";
import { CHANNELS, label, LENGTHS, OBJECTIVES, SERVICES, TONES, type MessageRequest, type Sender } from "@/domain/messages/options";

export const ANALYSIS_KINDS = ["analysis", "needs", "angle", "meeting_prep", "summary"] as const;
export type AnalysisKind = (typeof ANALYSIS_KINDS)[number];

export const AnalysisOutput = z.object({
  title: z.string(),
  summary: z.string(),
  facts: z.array(z.object({ statement: z.string(), source: z.string() })),
  hypotheses: z.array(z.object({ statement: z.string(), basis: z.string() })),
  recommendations: z.array(z.object({ title: z.string(), detail: z.string(), priority: z.enum(["haute", "moyenne", "basse"]) })),
  questions: z.array(z.string()),
  nextAction: z.string().nullable(),
  missing: z.array(z.string()),
});
export type AnalysisOutput = z.infer<typeof AnalysisOutput>;

export const MessageOutput = z.object({
  subject: z.string().nullable(),
  body: z.string(),
  factsUsed: z.array(z.string()),
  hypotheses: z.array(z.string()),
});

export const SearchDraftOutput = z.object({
  categories: z.array(z.string()),
  excludedCategories: z.array(z.string()),
  keyword: z.string().nullable(),
  location: z.object({
    kind: z.enum(["none", "city", "postal_code", "department", "region", "france"]),
    values: z.array(z.string()),
    radiusKm: z.number().nullable(),
  }),
  filters: z.object({
    website: z.enum(["any", "with", "without"]),
    social: z.enum(["any", "with", "without"]),
    phone: z.boolean(),
    email: z.boolean(),
    notMobileFriendly: z.boolean(),
    potential: z.array(z.enum(["site_creation", "redesign", "social"])),
  }),
  understood: z.array(z.string()),
  unsupported: z.array(z.string()),
  clarification: z.string().nullable(),
});
export type SearchDraftOutput = z.infer<typeof SearchDraftOutput>;

const RULES = `Règles impératives :
- Utilise UNIQUEMENT les faits fournis. N'invente jamais de chiffre, d'avis client, de note Google, de nom de dirigeant, de récompense, de concurrent ou de résultat.
- Sépare clairement les FAITS (avec leur source telle qu'indiquée) des HYPOTHÈSES (avec ce qui les fonde).
- Si une donnée manque, dis-le (« Non trouvé » ou « Inconnu ») au lieu de la supposer. Un site « non trouvé » n'est pas une preuve d'absence ; un site inaccessible n'est pas un site inexistant.
- N'utilise aucune donnée sensible ni caractéristique personnelle (âge, origine, santé, religion, opinions, situation familiale…).
- Prospection B2B respectueuse : pas de pression, pas de fausse urgence, possibilité de refuser facilement.
- Réponds en français, de façon concise et concrète.`;

export function systemPrompt(agencyName: string): string {
  const agency = agencyName.trim() || "l'agence";
  return `Tu es WEB LEADS AI, l'assistant commercial de ${agency}, une agence qui vend des services digitaux aux entreprises locales françaises : création et refonte de sites internet, gestion des réseaux sociaux, référencement local (SEO), réservation/commande en ligne et accompagnement digital.
Tu aides l'utilisateur à préparer sa prospection. Tu n'envoies jamais rien toi-même : l'utilisateur relit et valide tout.

${RULES}`;
}

const KIND_TASK: Record<AnalysisKind, string> = {
  analysis:
    "Analyse cette entreprise comme prospect : résume sa situation digitale observable, les opportunités commerciales pour l'agence et les limites des données. Les recommandations sont les actions commerciales à mener.",
  needs:
    "Identifie les besoins digitaux probables de cette entreprise, classés par priorité. Chaque recommandation est un besoin (titre = service concerné) relié explicitement aux faits qui le justifient ; ce qui n'est qu'hypothèse va dans « hypotheses ».",
  angle:
    "Propose le meilleur angle d'approche commerciale : accroche fondée sur un fait vérifié, canal recommandé et pourquoi, arguments, ce qu'il faut éviter. Les questions sont celles à poser au premier contact.",
  meeting_prep:
    "Prépare un rendez-vous commercial : objectifs du rendez-vous, points à vérifier, questions de découverte, arguments, objections probables avec réponses (dans les recommandations), et proposition à présenter.",
  summary:
    "Résume l'échange fourni par l'utilisateur : points clés, besoins exprimés, objections, engagements pris. « nextAction » = prochaine action recommandée (avec la date si elle est mentionnée). Les faits viennent de l'échange (source : « Échange du … ») ou des données de l'entreprise.",
};

export function analysisPrompt(kind: AnalysisKind, facts: CompanyFacts, input?: string): string {
  const parts = [`TÂCHE : ${KIND_TASK[kind]}`, "", factsToPrompt(facts)];
  if (input?.trim()) parts.push("", kind === "summary" ? "ÉCHANGE À RÉSUMER (texte saisi par l'utilisateur) :" : "PRÉCISIONS DE L'UTILISATEUR :", input.trim().slice(0, 6000));
  parts.push("", "Dans « missing », liste les informations utiles qui manquent pour mieux conseiller.");
  return parts.join("\n");
}

export function messagePrompt(facts: CompanyFacts, req: MessageRequest, sender: Sender, warnings: string[]): string {
  const channelRules: Record<MessageRequest["channel"], string> = {
    email: "E-mail de prospection B2B avec objet. Termine par la signature puis une ligne indiquant qu'il suffit de répondre « STOP » pour ne plus être contacté.",
    phone: "Script d'appel structuré (présentation, accroche, questions de découverte, proposition, objections fréquentes et réponses, conclusion). Pas d'objet (subject = null).",
    instagram: "Message privé Instagram : court, naturel, sans objet (subject = null), au plus un emoji.",
    facebook: "Message privé Facebook : court, naturel, sans objet (subject = null).",
    linkedin: "Message LinkedIn professionnel, sans objet (subject = null). En version courte : 300 caractères maximum (note d'invitation).",
  };
  const lengthRule: Record<MessageRequest["length"], string> = { court: "très court (3 à 5 phrases)", moyen: "moyen (6 à 10 phrases)", long: "développé, avec une courte liste de ce qui est inclus" };
  const lines = [
    `TÂCHE : rédige un message de ${req.purpose === "follow_up" ? "RELANCE (un premier contact a déjà eu lieu ; propose explicitement de ne plus relancer si ce n'est pas le bon moment)" : "PREMIER CONTACT"}.`,
    `Canal : ${label(CHANNELS, req.channel)} — ${channelRules[req.channel]}`,
    `Service proposé : ${label(SERVICES, req.service)}`,
    `Ton : ${label(TONES, req.tone)} (vouvoiement)`,
    `Longueur : ${lengthRule[req.length]}`,
    `Objectif : ${label(OBJECTIVES, req.objective)}`,
    "L'accroche doit s'appuyer sur UN fait vérifié de la liste (cite-le dans « factsUsed »). Si aucun fait ne s'y prête, utilise une accroche générale honnête, sans prétendre avoir constaté quoi que ce soit.",
    "Ne mentionne jamais le score d'opportunité au prospect. N'invente pas de prénom : commence par « Bonjour, ».",
    "",
    `EXPÉDITEUR : ${sender.senderName || "[Votre nom]"}${sender.senderRole ? `, ${sender.senderRole}` : ""} — ${sender.agencyName || "[Agence]"}${sender.senderPhone ? ` — ${sender.senderPhone}` : ""}${sender.senderEmail ? ` — ${sender.senderEmail}` : ""}`,
    sender.signature ? `SIGNATURE À UTILISER :\n${sender.signature}` : "",
    "",
    factsToPrompt(facts, { includeInteractions: req.purpose === "follow_up" }),
  ];
  if (warnings.length) lines.push("", "POINTS D'ATTENTION (à respecter) :", ...warnings.map((w) => `- ${w}`));
  if (req.instructions) lines.push("", `CONSIGNE SUPPLÉMENTAIRE DE L'UTILISATEUR : ${req.instructions}`);
  return lines.filter((l) => l !== "").join("\n");
}

export function searchSystemPrompt(): string {
  return `Tu convertis une demande de recherche de prospects (entreprises françaises) en paramètres structurés.
Règles :
- « categories » et « excludedCategories » ne contiennent QUE des identifiants de la liste fournie. Si un secteur demandé n'y figure pas, mets-le dans « unsupported » et, si utile, dans « keyword » (mot simple).
- « location.values » : noms de villes tels qu'écrits (kind=city), codes postaux à 5 chiffres (postal_code), codes de département (« 69 », « 2A ») (department), codes de région INSEE (region). Pour un rayon autour d'une ville, kind=city et radiusKm.
- N'invente aucun critère. Tout ce que tu ne peux pas traduire en paramètre va dans « unsupported » (ex. chiffre d'affaires, nombre d'avis, âge du gérant).
- Si la demande est ambiguë ou incomplète (pas de secteur, pas de zone, ville homonyme probable…), pose UNE question courte dans « clarification ».
- « understood » : liste courte, en français, de ce que tu as compris.`;
}

export function searchPrompt(text: string): string {
  const catalog = CATEGORIES.map((c) => `${c.slug} : ${c.label} (${c.keywords.slice(0, 4).join(", ")})`).join("\n");
  return `SECTEURS DISPONIBLES (identifiant : libellé) :\n${catalog}\n\nRÉGIONS (code INSEE) : 84 Auvergne-Rhône-Alpes, 27 Bourgogne-Franche-Comté, 53 Bretagne, 24 Centre-Val de Loire, 94 Corse, 44 Grand Est, 32 Hauts-de-France, 11 Île-de-France, 28 Normandie, 75 Nouvelle-Aquitaine, 76 Occitanie, 52 Pays de la Loire, 93 Provence-Alpes-Côte d'Azur, 01 Guadeloupe, 02 Martinique, 03 Guyane, 04 La Réunion, 06 Mayotte\n\nDEMANDE : ${text.slice(0, 500)}`;
}
