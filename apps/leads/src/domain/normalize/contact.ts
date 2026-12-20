/** Normalisation et validation des coordonnées (téléphone, e-mail, site, réseaux sociaux). */

// ─── Téléphone ───────────────────────────────────────────────────────────────
const DOM_PREFIXES = ["590", "594", "596", "262", "269", "508", "681", "687", "689"];

/**
 * Numéro français au format E.164 (+33XXXXXXXXX), ou null si le numéro n'est pas exploitable.
 * Accepte : 03 81 12 34 56 · +33 3 81 12 34 56 · +33 (0)3 81… · 0033 3 81… · 03.81.12.34.56
 */
export function normalizePhone(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let s = raw.trim().replace(/\(0\)/g, "").replace(/[\s.\-/()]/g, "");
  if (s.startsWith("00")) s = `+${s.slice(2)}`;
  if (/^0[1-9][0-9]{8}$/.test(s)) return `+33${s.slice(1)}`;
  if (/^\+33[1-9][0-9]{8}$/.test(s)) return s;
  if (/^\+33 ?0[1-9][0-9]{8}$/.test(s)) return `+33${s.slice(4)}`;
  for (const p of DOM_PREFIXES) {
    if (new RegExp(`^\\+${p}[0-9]{6,9}$`).test(s)) return s;
  }
  return null;
}

/** Affichage français : +33381123456 → 03 81 12 34 56 */
export function formatPhone(e164: string | null | undefined): string {
  if (!e164) return "";
  if (/^\+33[1-9][0-9]{8}$/.test(e164)) {
    const n = `0${e164.slice(3)}`;
    return n.replace(/(\d{2})(?=\d)/g, "$1 ").trim();
  }
  return e164;
}

export function phoneHref(e164: string): string {
  return `tel:${e164}`;
}

/** Numéros surtaxés / spéciaux : signalés, jamais utilisés comme preuve de joignabilité directe. */
export function isSpecialRatePhone(e164: string): boolean {
  return /^\+3389/.test(e164) || /^\+3381/.test(e164) || /^\+3382/.test(e164);
}

// ─── E-mail ──────────────────────────────────────────────────────────────────
const EMAIL_RE = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,24}$/i;
const PLACEHOLDER_LOCAL = new Set(["example", "exemple", "email", "e-mail", "mail", "votre-email", "votreemail", "nom", "name", "user", "test", "your", "youremail"]);
const PLACEHOLDER_DOMAINS = ["example.com", "exemple.com", "example.fr", "domain.com", "domaine.com", "email.com", "sentry.io", "wixpress.com", "sentry-next.wixpress.com", "mysite.com", "yourdomain.com"];
const ASSET_EXT = /\.(png|jpe?g|gif|svg|webp|avif|css|js|ico)$/i;

export function normalizeEmail(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const s = raw.trim().replace(/^mailto:/i, "").split("?")[0]!.trim().toLowerCase();
  if (!EMAIL_RE.test(s) || s.length > 254) return null;
  if (ASSET_EXT.test(s)) return null; // ex. logo@2x.png
  const [local, domain] = s.split("@") as [string, string];
  if (PLACEHOLDER_LOCAL.has(local) && /example|exemple|domain|domaine/.test(domain)) return null;
  if (PLACEHOLDER_DOMAINS.some((d) => domain === d || domain.endsWith(`.${d}`))) return null;
  return s;
}

// ─── Sites et réseaux sociaux ───────────────────────────────────────────────
export type SocialNetwork = "facebook" | "instagram" | "linkedin" | "tiktok" | "youtube" | "x" | "pinterest";

const SOCIAL_HOSTS: Array<[RegExp, SocialNetwork]> = [
  [/(^|\.)facebook\.com$|(^|\.)fb\.com$|(^|\.)fb\.me$/, "facebook"],
  [/(^|\.)instagram\.com$/, "instagram"],
  [/(^|\.)linkedin\.com$/, "linkedin"],
  [/(^|\.)tiktok\.com$/, "tiktok"],
  [/(^|\.)youtube\.com$|(^|\.)youtu\.be$/, "youtube"],
  [/(^|\.)twitter\.com$|(^|\.)x\.com$/, "x"],
  [/(^|\.)pinterest\.(com|fr)$/, "pinterest"],
];

/** Annuaires, plateformes de réservation et pages d'agrégateurs : ce ne sont pas des sites officiels. */
const DIRECTORY_HOSTS = [
  "pagesjaunes.fr", "google.com", "google.fr", "goo.gl", "maps.app.goo.gl", "tripadvisor.fr", "tripadvisor.com",
  "yelp.fr", "yelp.com", "thefork.fr", "lafourchette.com", "ubereats.com", "deliveroo.fr", "justeat.fr",
  "booking.com", "airbnb.fr", "airbnb.com", "planity.com", "treatwell.fr", "doctolib.fr", "leboncoin.fr",
  "societe.com", "pappers.fr", "infogreffe.fr", "annuaire-entreprises.data.gouv.fr", "linktr.ee", "solocal.com",
  "mappy.com", "petitfute.com", "kelest.fr", "118712.fr", "hoodspot.fr", "waze.com", "habitatpresto.com",
];

export type WebsiteKind = "site" | "social" | "directory";

export type ParsedUrl = { url: string; domain: string; kind: WebsiteKind; network?: SocialNetwork };

/** Normalise une URL publiée (ajoute https:// si absent) et la classe : site, réseau social ou annuaire. */
export function parseWebsite(raw: string | null | undefined): ParsedUrl | null {
  if (!raw) return null;
  let s = raw.trim();
  if (!s || /\s/.test(s.replace(/\s+$/, ""))) s = s.split(/\s+/)[0] ?? "";
  if (!s) return null;
  if (s.startsWith("//")) s = `https:${s}`;
  if (!/^https?:\/\//i.test(s)) s = `https://${s}`;
  let u: URL;
  try {
    u = new URL(s);
  } catch {
    return null;
  }
  if (!/^https?:$/.test(u.protocol) || !u.hostname.includes(".")) return null;
  const host = u.hostname.toLowerCase().replace(/^www\./, "");
  if (/^(localhost|[0-9.]+|\[.*\])$/.test(host)) return null;
  // Paramètres de suivi retirés
  for (const k of [...u.searchParams.keys()]) if (/^(utm_|fbclid|gclid|ref$)/i.test(k)) u.searchParams.delete(k);
  u.hash = "";
  const url = u.toString().replace(/\/$/, "");
  for (const [re, network] of SOCIAL_HOSTS) if (re.test(host)) return { url, domain: host, kind: "social", network };
  if (DIRECTORY_HOSTS.some((d) => host === d || host.endsWith(`.${d}`))) return { url, domain: host, kind: "directory" };
  return { url, domain: host, kind: "site" };
}

/** Domaines partagés par de nombreux établissements (sous-domaines gratuits) : jamais une preuve d'identité. */
export function isSharedHostingDomain(domain: string): boolean {
  return /(^|\.)(wixsite\.com|jimdosite\.com|jimdo\.com|business\.site|sites\.google\.com|blogspot\.com|wordpress\.com|over-blog\.com|e-monsite\.com|webnode\.fr|site-solocal\.com|pagesperso-orange\.fr|free\.fr|github\.io|netlify\.app|vercel\.app)$/.test(
    domain,
  );
}

/** Identifiant de profil social (dernier segment utile de l'URL). */
export function socialHandle(url: string): string | null {
  try {
    const u = new URL(url);
    const seg = u.pathname.split("/").filter(Boolean);
    if (seg.length === 0) return null;
    const first = seg[0]!.toLowerCase();
    if (["pages", "pg", "company", "in", "channel", "c", "user"].includes(first) && seg[1]) return decodeURIComponent(seg[1]);
    if (["sharer", "share", "intent", "plugins", "dialog", "tr", "watch", "p", "reel", "explore", "hashtag", "groups"].includes(first)) return null;
    return decodeURIComponent(seg[0]!).replace(/^@/, "");
  } catch {
    return null;
  }
}

/** Les liens de partage (« partager sur Facebook ») ne sont pas des profils de l'entreprise. */
export function isShareLink(url: string): boolean {
  return /sharer|share\?|\/share\/|intent\/tweet|plugins\/|dialog\/|\/tr\?|addtoany|pin\/create/i.test(url);
}

// ─── Adresse ────────────────────────────────────────────────────────────────
const ABBREVIATIONS: Record<string, string> = {
  av: "avenue", ave: "avenue", bd: "boulevard", bld: "boulevard", blvd: "boulevard", r: "rue", pl: "place",
  ch: "chemin", chem: "chemin", che: "chemin", rte: "route", imp: "impasse", all: "allee", sq: "square",
  fg: "faubourg", fbg: "faubourg", qu: "quai", crs: "cours", lot: "lotissement", res: "residence", za: "zone",
  zi: "zone", zac: "zone", st: "saint", ste: "sainte", pte: "porte", prom: "promenade", hab: "hameau", ham: "hameau",
};

/** Clé d'adresse comparable : « 12 bis Av. Jean-Jaurès » + 25000 → « 12 bis avenue jean jaures 25000 ». */
export function normalizeAddress(line: string | null | undefined, postalCode?: string | null): string {
  if (!line) return "";
  const words = line
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .map((w) => ABBREVIATIONS[w] ?? w)
    .filter((w) => w !== "france");
  const key = words.join(" ");
  return postalCode && !key.includes(postalCode) ? `${key} ${postalCode}` : key;
}
