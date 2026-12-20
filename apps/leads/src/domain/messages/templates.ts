/**
 * Générateur de messages sans IA (modèles par secteur × canal × service × ton × longueur × objectif).
 *
 * Il n'utilise que des faits vérifiés : l'accroche s'appuie sur un constat réel (analyse du site,
 * absence de site dans les sources consultées, réseau social connu…). Les phrases sur les habitudes
 * des clients d'un secteur sont des généralités commerciales formulées comme telles (« souvent »),
 * jamais des affirmations sur l'entreprise. Aucun message n'est envoyé automatiquement.
 */
import type { SectorAngle } from "@/domain/categories/catalog";
import type { CompanyFacts } from "./facts";
import { NETWORK_LABEL } from "./facts";
import { label, OBJECTIVES, type MessageRequest, type Sender, type Service } from "./options";

type AngleContent = { showcase: [string, string, string]; habit: string; question: string };

const ANGLES: Record<SectorAngle, AngleContent> = {
  restaurant: {
    showcase: ["votre carte", "vos plus beaux plats en photo", "vos horaires et la réservation"],
    habit: "beaucoup de clients consultent la carte et les photos sur leur téléphone avant de choisir où manger",
    question: "Vos clients réservent-ils plutôt par téléphone, sur place ou en ligne ?",
  },
  coiffure: {
    showcase: ["vos prestations et vos tarifs", "vos réalisations", "la prise de rendez-vous en ligne"],
    habit: "de plus en plus de clients prennent rendez-vous en ligne, souvent en dehors des heures d'ouverture",
    question: "Comment vos clients prennent-ils rendez-vous aujourd'hui ?",
  },
  beaute: {
    showcase: ["vos soins et vos tarifs", "l'ambiance de votre institut", "la réservation en ligne"],
    habit: "les clientes comparent souvent les soins et les tarifs en ligne avant de réserver",
    question: "Quelle part de vos rendez-vous arrive par téléphone ?",
  },
  artisan_batiment: {
    showcase: ["vos chantiers réalisés", "votre zone d'intervention", "une demande de devis en quelques clics"],
    habit: "les particuliers cherchent souvent un artisan sur Google et regardent ses réalisations avant de demander un devis",
    question: "Vos chantiers viennent-ils surtout du bouche-à-oreille ?",
  },
  menuiserie: {
    showcase: ["vos réalisations sur mesure", "vos matériaux et savoir-faire", "une demande de devis simple"],
    habit: "pour un projet sur mesure, les clients veulent souvent voir des réalisations avant de prendre contact",
    question: "Avez-vous des photos de vos réalisations récentes que vous aimeriez mettre en valeur ?",
  },
  garage: {
    showcase: ["vos services et vos tarifs", "vos horaires", "la prise de rendez-vous"],
    habit: "les automobilistes cherchent souvent un garage proche sur leur téléphone, au moment où ils en ont besoin",
    question: "Comment les nouveaux clients découvrent-ils votre garage ?",
  },
  immobilier: {
    showcase: ["vos biens", "vos services d'estimation", "votre connaissance du secteur"],
    habit: "les vendeurs comparent souvent plusieurs agences en ligne avant de confier leur bien",
    question: "D'où viennent aujourd'hui la plupart de vos mandats ?",
  },
  commerce_alimentaire: {
    showcase: ["vos produits", "vos horaires", "vos commandes spéciales"],
    habit: "les clients vérifient souvent les horaires et les produits en ligne avant de se déplacer",
    question: "Proposez-vous des commandes à l'avance ou des produits de saison à faire connaître ?",
  },
  commerce: {
    showcase: ["vos produits", "votre boutique", "vos horaires et votre accès"],
    habit: "beaucoup de clients vérifient en ligne qu'un commerce propose ce qu'ils cherchent avant de se déplacer",
    question: "Vos clients vous trouvent-ils plutôt en passant devant la boutique ou en ligne ?",
  },
  hebergement: {
    showcase: ["vos chambres", "vos disponibilités", "la réservation en direct"],
    habit: "les voyageurs comparent en ligne, et la réservation en direct évite une partie des commissions des plateformes",
    question: "Quelle part de vos réservations passe par les plateformes ?",
  },
  sante: {
    showcase: ["vos domaines de prise en charge", "vos horaires et l'accès au cabinet", "la prise de rendez-vous"],
    habit: "les patients cherchent souvent les informations pratiques (accès, horaires, prise de rendez-vous) en ligne",
    question: "Les informations pratiques sur votre cabinet sont-elles faciles à trouver en ligne ?",
  },
  profession_liberale: {
    showcase: ["vos domaines d'expertise", "votre cabinet", "une prise de contact simple"],
    habit: "les clients cherchent souvent un professionnel de confiance en ligne avant de le contacter",
    question: "Comment vos nouveaux clients vous trouvent-ils aujourd'hui ?",
  },
  services_entreprises: {
    showcase: ["vos services", "vos références", "un formulaire de contact efficace"],
    habit: "les décideurs consultent souvent le site d'un prestataire avant de le contacter",
    question: "Votre site actuel vous apporte-t-il des demandes de contact ?",
  },
  sport_loisirs: {
    showcase: ["vos activités", "vos horaires et vos tarifs", "l'inscription ou la réservation"],
    habit: "beaucoup de personnes choisissent une activité après avoir regardé photos, horaires et tarifs en ligne",
    question: "Comment les nouveaux adhérents ou clients vous découvrent-ils ?",
  },
  industrie: {
    showcase: ["votre savoir-faire", "vos capacités de production", "vos références"],
    habit: "les acheteurs professionnels consultent souvent le site d'un fournisseur avant une consultation",
    question: "Votre site reflète-t-il bien vos capacités actuelles ?",
  },
  transport: {
    showcase: ["vos services", "votre zone d'intervention", "une demande de devis rapide"],
    habit: "les clients comparent souvent plusieurs prestataires en ligne avant de demander un devis",
    question: "Recevez-vous aujourd'hui des demandes de devis par internet ?",
  },
  services_personne: {
    showcase: ["vos services", "votre zone d'intervention", "une prise de contact rapide"],
    habit: "les familles cherchent souvent un prestataire de confiance en ligne avant de l'appeler",
    question: "Comment les familles vous trouvent-elles aujourd'hui ?",
  },
  generique: {
    showcase: ["votre activité", "vos services", "vos coordonnées"],
    habit: "beaucoup de clients cherchent une entreprise en ligne avant de la contacter",
    question: "Comment vos nouveaux clients vous trouvent-ils aujourd'hui ?",
  },
};

const SERVICE_SHORT: Record<Service, string> = {
  site_vitrine: "un site internet",
  refonte: "la refonte de votre site",
  reseaux_sociaux: "la gestion de vos réseaux sociaux",
  seo_local: "votre référencement local",
  reservation: "la réservation ou la commande en ligne",
  pack_digital: "un accompagnement digital complet",
};

const INCLUDES: Record<Service, [string, string, string]> = {
  site_vitrine: ["un site clair, adapté aux smartphones", "une présence sur Google dans votre secteur", "des mises à jour simples, sans compétence technique"],
  refonte: ["un design moderne, adapté aux smartphones", "un site plus rapide et sécurisé (HTTPS)", "une structure pensée pour Google"],
  reseaux_sociaux: ["un calendrier de publications régulier", "des visuels soignés à votre image", "un suivi des résultats chaque mois"],
  seo_local: ["l'optimisation de votre fiche d'établissement", "des pages adaptées aux recherches locales", "un suivi de votre visibilité"],
  reservation: ["un module de réservation ou de commande", "des confirmations automatiques pour vos clients", "aucune commission prélevée par une plateforme"],
  pack_digital: ["site internet", "référencement local", "réseaux sociaux, avec un interlocuteur unique"],
};

function cityPart(f: CompanyFacts): string {
  return f.city ? `à ${f.city}` : "de votre secteur";
}

function valueStatement(service: Service, f: CompanyFacts): string {
  const [s0, s1, s2] = ANGLES[f.angle].showcase;
  switch (service) {
    case "site_vitrine":
      return `un site simple et efficace qui présente ${s0}, ${s1} et ${s2}, visible sur Google et agréable à consulter sur téléphone`;
    case "refonte":
      return `moderniser votre site pour qu'il soit rapide, adapté aux smartphones et mieux référencé, en mettant en avant ${s0} et ${s1}`;
    case "reseaux_sociaux":
      return `animer vos réseaux sociaux avec des publications régulières qui montrent ${s0} et ${s1}`;
    case "seo_local":
      return `améliorer votre visibilité sur Google, pour apparaître quand on cherche des ${f.sectorNoun} ${cityPart(f)}`;
    case "reservation":
      return "permettre à vos clients de réserver ou de commander en ligne, directement chez vous, sans passer par une plateforme";
    case "pack_digital":
      return `vous accompagner sur l'ensemble de votre présence en ligne (site, Google, réseaux sociaux), avec une seule équipe qui met en avant ${s0} et ${s2}`;
  }
}

type Observation = { text: string; factKey: string };

/** Constat vérifié servant d'accroche, choisi selon le service proposé. Jamais inventé. */
export function pickObservation(f: CompanyFacts, service: Service): Observation | null {
  const domain = f.website.domain ?? "votre site";
  const issues = new Set(f.audit?.outcome === "ok" ? f.audit.issues.map((i) => i.code) : []);
  const auditDate = f.audit ? new Date(f.audit.analyzedAt).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" }) : "";

  const siteObs: Observation[] = [];
  if (issues.has("no_viewport")) siteObs.push({ text: `en consultant ${domain}, j'ai remarqué que le site ne semble pas adapté à l'affichage sur smartphone`, factKey: "audit_no_viewport" });
  if (issues.has("no_https")) siteObs.push({ text: `en consultant ${domain}, j'ai remarqué que le site ne s'affiche pas en connexion sécurisée (HTTPS) : certains navigateurs le signalent comme « non sécurisé »`, factKey: "audit_no_https" });
  if (issues.has("old_copyright") && f.audit?.copyrightYear) siteObs.push({ text: `en consultant ${domain}, j'ai remarqué que la mention de copyright du site date de ${f.audit.copyrightYear}`, factKey: "audit_old_copyright" });
  if (issues.has("slow") && f.audit?.responseMs) siteObs.push({ text: `en consultant ${domain}, j'ai remarqué que le site a mis ${(f.audit.responseMs / 1000).toFixed(1).replace(".", ",")} s à répondre lors de mon test du ${auditDate}`, factKey: "audit_slow" });
  if (issues.has("no_meta")) siteObs.push({ text: `en consultant ${domain}, j'ai remarqué que le site n'a pas de description pour les résultats de recherche Google`, factKey: "audit_no_meta" });

  const social = f.socials[0];
  const socialOnly: Observation | null = f.website.socialOnly && social ? { text: `j'ai vu que votre présence en ligne passe surtout par votre page ${NETWORK_LABEL[social.network] ?? social.network}`, factKey: `social_${social.network}` } : null;
  const noSite: Observation | null =
    f.website.status === "none_found" && !f.website.url ? { text: `je n'ai pas trouvé de site internet pour ${f.name} dans les annuaires publics que j'ai consultés`, factKey: "website_absent" } : null;
  const unreachable: Observation | null =
    f.audit?.outcome === "unreachable" ? { text: `j'ai essayé de consulter ${domain} le ${auditDate}, sans succès (c'est peut-être passager)`, factKey: "audit_unreachable" } : null;
  const noSocial: Observation | null =
    f.socials.length === 0 && f.audit?.outcome === "ok" && issues.has("no_socials") ? { text: "je n'ai pas trouvé de lien vers vos réseaux sociaux sur votre site", factKey: "audit_no_socials" } : null;

  const order: (Observation | null | undefined)[] =
    service === "reseaux_sociaux"
      ? [noSocial, socialOnly, ...siteObs.slice(0, 1), noSite]
      : service === "seo_local"
        ? [siteObs.find((o) => o.factKey === "audit_no_meta"), noSite, socialOnly, ...siteObs, unreachable]
        : [...siteObs, unreachable, socialOnly, noSite, noSocial];
  return order.find((o): o is Observation => !!o) ?? null;
}

function greeting(tone: MessageRequest["tone"], channel: MessageRequest["channel"]): string {
  if (tone === "decontracte" && (channel === "instagram" || channel === "facebook")) return "Bonjour 👋";
  return "Bonjour,";
}

function signOff(tone: MessageRequest["tone"]): string {
  switch (tone) {
    case "chaleureux":
      return "Belle journée à vous,";
    case "direct":
      return "Cordialement,";
    case "decontracte":
      return "À bientôt,";
    default:
      return "Bien cordialement,";
  }
}

function cta(objective: MessageRequest["objective"], purpose: MessageRequest["purpose"]): string {
  const base: Record<MessageRequest["objective"], string> = {
    rendez_vous: "Seriez-vous disponible pour un court échange la semaine prochaine, sur place ou en visio ?",
    appel: "Auriez-vous 10 minutes cette semaine pour un appel rapide ?",
    audit: "Je peux vous envoyer un diagnostic gratuit de votre présence en ligne, sans engagement. Cela vous intéresse ?",
    devis: "Je peux vous préparer une proposition chiffrée adaptée à votre activité, sans engagement. Voulez-vous que je vous l'envoie ?",
    reponse: "Est-ce un sujet qui vous intéresse en ce moment ?",
  };
  return purpose === "follow_up" ? `${base[objective]} Si ce n'est pas le bon moment, dites-le-moi simplement et je ne vous relancerai pas.` : base[objective];
}

function introLine(sender: Sender, f: CompanyFacts, tone: MessageRequest["tone"]): string {
  const who = sender.senderName ? `${sender.senderName}${sender.agencyName ? `, de ${sender.agencyName}` : ""}` : sender.agencyName || "[Votre nom]";
  return tone === "direct"
    ? `${who}. J'accompagne les ${f.sectorNoun} ${cityPart(f)} sur leur présence en ligne.`
    : `Je suis ${who}. J'accompagne les ${f.sectorNoun} ${cityPart(f)} dans leur présence en ligne.`;
}

function signature(sender: Sender, short = false): string {
  if (sender.signature.trim() && !short) return sender.signature.trim();
  const name = sender.senderName || "[Votre nom]";
  if (short) return `${name}${sender.agencyName ? ` — ${sender.agencyName}` : ""}`;
  return [name, [sender.senderRole, sender.agencyName].filter(Boolean).join(" · "), sender.senderPhone, sender.senderEmail].filter(Boolean).join("\n");
}

function lastContactPart(f: CompanyFacts): string {
  const d = f.prospect?.lastContactAt;
  return d ? ` du ${new Date(d).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "long" })}` : "";
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function subjectFor(service: Service, f: CompanyFacts, purpose: MessageRequest["purpose"]): string {
  if (purpose === "follow_up") return `Suite à mon message — ${f.name}`;
  switch (service) {
    case "site_vitrine":
      return `${f.name} : votre présence sur internet`;
    case "refonte":
      return f.website.domain ? `Votre site ${f.website.domain}` : `${f.name} : votre site internet`;
    case "reseaux_sociaux":
      return `${f.name} sur les réseaux sociaux`;
    case "seo_local":
      return `Être trouvé sur Google ${cityPart(f)}`;
    case "reservation":
      return `Réservations en ligne pour ${f.name}`;
    case "pack_digital":
      return `${f.name} : votre visibilité en ligne`;
  }
}

/** Avertissements de cohérence entre l'offre, le canal et les faits connus. */
export function messageWarnings(f: CompanyFacts, req: MessageRequest, sender: Sender): string[] {
  const w: string[] = [];
  if (f.doNotContact) w.push("Cette entreprise est marquée « Ne plus contacter » ou opposée à la prospection : n'envoyez pas ce message.");
  const hasSite = !!f.website.url;
  if (req.service === "refonte" && !hasSite) w.push("Aucun site connu pour cette entreprise : l'offre « refonte » n'est peut-être pas adaptée.");
  if (req.service === "site_vitrine" && hasSite && f.website.status !== "unreachable") w.push("Un site existe déjà : une offre de refonte serait peut-être plus pertinente.");
  if (req.channel === "email" && !f.hasEmail) w.push("Aucune adresse e-mail connue : vérifiez le destinataire avant l'envoi.");
  if (req.channel === "phone" && !f.hasPhone) w.push("Aucun numéro de téléphone connu pour cette entreprise.");
  for (const n of ["instagram", "facebook", "linkedin"] as const) {
    if (req.channel === n && !f.socials.some((s) => s.network === n)) w.push(`Aucun compte ${NETWORK_LABEL[n]} connu pour cette entreprise : vérifiez avant d'envoyer.`);
  }
  if (f.angle === "sante") w.push("Professions de santé : la communication est encadrée par des règles déontologiques. Restez sur l'information pratique, sans promesse ni publicité.");
  if (!sender.senderName) w.push("Votre nom n'est pas renseigné (Paramètres > Profil d'expéditeur) : complétez la signature.");
  if (req.purpose === "follow_up" && !f.prospect?.lastContactAt && f.interactions.length === 0) w.push("Aucun échange précédent n'est enregistré : une relance n'est peut-être pas appropriée.");
  return w;
}

export type GeneratedMessage = { subject: string | null; body: string; factsUsed: string[]; warnings: string[] };

export function generateTemplateMessage(f: CompanyFacts, req: MessageRequest, sender: Sender): GeneratedMessage {
  const angle = ANGLES[f.angle];
  const obs = pickObservation(f, req.service);
  const factsUsed = obs ? [f.facts.find((x) => x.key === obs.factKey)?.value ?? obs.factKey] : [];
  const value = valueStatement(req.service, f);
  const warnings = messageWarnings(f, req, sender);
  const followUp = req.purpose === "follow_up";

  if (req.channel === "phone") {
    const lines = [
      `SCRIPT D'APPEL — ${f.name}`,
      `Objectif : ${label(OBJECTIVES, req.objective)}`,
      "",
      "1. Présentation",
      followUp
        ? `« Bonjour, ${sender.senderName || "[Votre nom]"}${sender.agencyName ? ` de ${sender.agencyName}` : ""}. Je vous avais contacté${lastContactPart(f)} au sujet de ${SERVICE_SHORT[req.service]}. Vous avez deux minutes ? »`
        : `« Bonjour, ${sender.senderName || "[Votre nom]"}${sender.agencyName ? ` de ${sender.agencyName}` : ""}. J'accompagne les ${f.sectorNoun} ${cityPart(f)} dans leur présence en ligne. Je vous dérange deux minutes ? »`,
      "",
      "2. Accroche",
      obs ? `« ${capitalize(obs.text)}. »` : `« ${capitalize(angle.habit)}. »`,
      "",
      "3. Questions de découverte",
      "- « Comment vos nouveaux clients vous trouvent-ils aujourd'hui ? »",
      `- « ${angle.question} »`,
      `- « Avez-vous déjà réfléchi à ${SERVICE_SHORT[req.service]} ? »`,
      "",
      "4. Proposition",
      `« Ce que je propose, c'est ${value}. »`,
    ];
    if (req.length !== "court") {
      lines.push(
        "",
        "5. Objections fréquentes",
        "- « Je n'ai pas le temps » → « Je comprends. Je vous propose 10 minutes au moment qui vous arrange, pas plus. »",
        "- « J'ai déjà assez de clients » → « Tant mieux ! Un site sert aussi à gagner du temps : horaires, questions fréquentes, demandes mieux qualifiées. »",
        "- « C'est trop cher » → « Je peux vous préparer une proposition chiffrée précise, sans engagement, pour que vous jugiez sur pièce. »",
        "- « J'ai déjà quelqu'un » → « Très bien. Si vous le souhaitez, je vous envoie un diagnostic gratuit pour avoir un second avis. »",
      );
    }
    lines.push("", `${req.length !== "court" ? "6" : "5"}. Conclusion`, `« ${cta(req.objective, req.purpose)} »`, "", "En cas de refus : remercier, et demander si la personne préfère ne plus être recontactée (à noter dans le CRM).");
    return { subject: null, body: lines.join("\n"), factsUsed, warnings };
  }

  const isDm = req.channel === "instagram" || req.channel === "facebook";
  const parts: string[] = [];
  parts.push(greeting(req.tone, req.channel));

  if (followUp) {
    parts.push(`Je me permets de revenir vers vous suite à mon message${lastContactPart(f)} au sujet de ${SERVICE_SHORT[req.service]} pour ${f.name}.`);
    if (req.length !== "court") parts.push(`Pour rappel, l'idée serait de ${value}.`);
  } else {
    const intro = isDm ? null : introLine(sender, f, req.tone);
    const hook = obs ? `${capitalize(obs.text)}.` : `${capitalize(angle.habit)}.`;
    if (intro && req.length !== "court") parts.push(intro);
    parts.push(intro && req.length === "court" ? `${intro} ${hook}` : hook);
    if (req.length !== "court") {
      if (obs) parts.push(`Or ${angle.habit}.`);
      parts.push(`Je vous propose de ${value}.`);
    } else if (!obs) {
      parts.push(`Je vous propose ${SERVICE_SHORT[req.service]} adapté à votre activité.`);
    }
    if (req.length === "long") {
      parts.push(["Concrètement :", ...INCLUDES[req.service].map((i) => `• ${i}`)].join("\n"));
      parts.push("Je vous explique tout simplement, sans jargon et sans engagement.");
    }
  }
  parts.push(cta(req.objective, req.purpose));

  if (req.channel === "email") {
    parts.push(`${signOff(req.tone)}\n${signature(sender)}`);
    parts.push("Si vous ne souhaitez plus recevoir de messages de ma part, répondez simplement « STOP ».");
  } else {
    parts.push(signature(sender, true));
  }

  let body = parts.join("\n\n");
  if (req.channel === "linkedin" && req.length === "court" && body.length > 300) {
    // Une note d'invitation LinkedIn est limitée en longueur : version resserrée.
    body = [greeting(req.tone, req.channel), obs ? `${capitalize(obs.text)}.` : `J'accompagne les ${f.sectorNoun} ${cityPart(f)} dans leur présence en ligne.`, cta(req.objective, req.purpose), signature(sender, true)].join("\n\n");
    if (body.length > 300) warnings.push("Message de plus de 300 caractères : trop long pour une note d'invitation LinkedIn.");
  }

  return { subject: req.channel === "email" ? subjectFor(req.service, f, req.purpose) : null, body, factsUsed, warnings };
}
