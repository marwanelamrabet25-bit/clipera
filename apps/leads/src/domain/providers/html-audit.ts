/**
 * Analyse d'une page HTML déjà téléchargée : extraction de signaux mesurables, sans exécution de script.
 * Ce n'est pas un audit SEO complet : chaque indicateur est une observation brute, datée.
 */
import { normalizeEmail, normalizePhone, parseWebsite, isShareLink, socialHandle, type SocialNetwork } from "@/domain/normalize/contact";

export type HtmlSignals = {
  title: string | null;
  metaDescription: string | null;
  hasViewport: boolean;
  h1Count: number;
  hasContactForm: boolean;
  phones: string[];
  emails: string[];
  socials: Array<{ network: SocialNetwork; url: string; handle: string | null }>;
  hasLocalInfo: boolean;
  cms: string | null;
  copyrightYear: number | null;
  contactPageUrl: string | null;
  lang: string | null;
  hasStructuredData: boolean;
};

const decodeEntities = (s: string) =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(Number.parseInt(n, 16)));

const clean = (s: string | undefined | null, max = 300) => {
  if (!s) return null;
  const v = decodeEntities(s).replace(/\s+/g, " ").trim();
  return v ? v.slice(0, max) : null;
};

function metaContent(html: string, name: string): string | null {
  const re = new RegExp(`<meta[^>]+(?:name|property)\\s*=\\s*["']${name}["'][^>]*>`, "i");
  const tag = html.match(re)?.[0];
  if (!tag) return null;
  return clean(tag.match(/content\s*=\s*["']([^"']*)["']/i)?.[1]);
}

function detectCms(html: string): string | null {
  const gen = metaContent(html, "generator")?.toLowerCase() ?? "";
  if (gen.includes("wordpress") || /wp-content\/|wp-includes\//i.test(html)) return "WordPress";
  if (gen.includes("wix") || /static\.wixstatic\.com|wix\.com/i.test(html)) return "Wix";
  if (/cdn\.shopify\.com|Shopify\.theme/i.test(html)) return "Shopify";
  if (gen.includes("squarespace") || /squarespace\.com/i.test(html)) return "Squarespace";
  if (gen.includes("jimdo") || /jimdo(cdn)?\.com/i.test(html)) return "Jimdo";
  if (gen.includes("webflow") || /webflow\.(com|io)/i.test(html)) return "Webflow";
  if (gen.includes("prestashop") || /prestashop/i.test(html)) return "PrestaShop";
  if (gen.includes("joomla")) return "Joomla";
  if (gen.includes("drupal") || /drupal-settings-json/i.test(html)) return "Drupal";
  if (/__NEXT_DATA__|\/_next\/static\//.test(html)) return "Next.js";
  if (/site-solocal|solocal/i.test(html)) return "Solocal";
  if (gen.includes("e-monsite") || /e-monsite\.com/i.test(html)) return "e-monsite";
  return gen ? gen.slice(0, 40) : null;
}

/** Texte visible approximatif (scripts, styles et balises retirés). */
export function visibleText(html: string): string {
  return decodeEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/\s+/g, " ")
    .trim();
}

export function analyzeHtml(html: string, pageUrl: string, now = new Date()): HtmlSignals {
  const h = html.slice(0, 1_500_000);
  const title = clean(h.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1], 200);
  const metaDescription = metaContent(h, "description");
  const hasViewport = /<meta[^>]+name\s*=\s*["']viewport["'][^>]*width\s*=\s*device-width/i.test(h) || /<meta[^>]+content\s*=\s*["'][^"']*width=device-width[^"']*["'][^>]+name\s*=\s*["']viewport["']/i.test(h);
  const h1Count = (h.match(/<h1[\s>]/gi) ?? []).length;
  const forms = h.match(/<form[\s\S]*?<\/form>/gi) ?? [];
  const hasContactForm = forms.some((f) => /<textarea/i.test(f) || (/type\s*=\s*["']email["']/i.test(f) && !/search/i.test(f)));
  const text = visibleText(h);

  // Liens
  const hrefs = [...h.matchAll(/href\s*=\s*["']([^"'#]+)["']/gi)].map((m) => decodeEntities(m[1]!.trim()));
  const phones = new Set<string>();
  const emails = new Set<string>();
  const socials: HtmlSignals["socials"] = [];
  let contactPageUrl: string | null = null;
  let base: URL | null = null;
  try {
    base = new URL(pageUrl);
  } catch {
    base = null;
  }

  for (const href of hrefs) {
    if (/^tel:/i.test(href)) {
      const p = normalizePhone(decodeURIComponent(href.slice(4)));
      if (p) phones.add(p);
      continue;
    }
    if (/^mailto:/i.test(href)) {
      const e = normalizeEmail(decodeURIComponent(href.slice(7).split("?")[0] ?? ""));
      if (e) emails.add(e);
      continue;
    }
    if (/^(javascript|data):/i.test(href)) continue;
    let abs: URL | null = null;
    try {
      abs = base ? new URL(href, base) : new URL(href);
    } catch {
      continue;
    }
    if (!/^https?:$/.test(abs.protocol)) continue;
    if (base && abs.hostname === base.hostname) {
      if (!contactPageUrl && /contact|nous-joindre|coordonnees|nous-contacter/i.test(abs.pathname)) contactPageUrl = abs.toString();
      continue;
    }
    if (isShareLink(abs.toString())) continue;
    const p = parseWebsite(abs.toString());
    if (p?.kind === "social" && p.network) {
      const handle = socialHandle(p.url);
      if (handle && !socials.some((s) => s.network === p.network)) socials.push({ network: p.network, url: p.url, handle });
    }
  }

  // Numéros et adresses e-mail affichés en clair
  for (const m of text.matchAll(/(?:\+33\s?|0)[1-9](?:[\s.-]?\d{2}){4}/g)) {
    const p = normalizePhone(m[0]);
    if (p) phones.add(p);
    if (phones.size > 10) break;
  }
  for (const m of text.matchAll(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g)) {
    const e = normalizeEmail(m[0]);
    if (e) emails.add(e);
    if (emails.size > 10) break;
  }

  const hasStructuredData = /application\/ld\+json/i.test(h);
  const hasLocalInfo =
    /\b\d{5}\b/.test(text) && /\b(rue|avenue|boulevard|place|chemin|route|allée|impasse|quai|cours)\b/i.test(text)
      ? true
      : /"@type"\s*:\s*"(LocalBusiness|Restaurant|Store|[A-Za-z]+Business)"/.test(h) || /horaires|heures d'ouverture|ouvert du/i.test(text);

  let copyrightYear: number | null = null;
  const years = [...text.matchAll(/(?:©|&copy;|copyright)\s*(?:\d{4}\s*[-–]\s*)?(\d{4})/gi)].map((m) => Number(m[1]));
  const valid = years.filter((y) => y >= 1995 && y <= now.getFullYear() + 1);
  if (valid.length) copyrightYear = Math.max(...valid);

  return {
    title,
    metaDescription,
    hasViewport,
    h1Count,
    hasContactForm,
    phones: [...phones].slice(0, 10),
    emails: [...emails].slice(0, 10),
    socials,
    hasLocalInfo,
    cms: detectCms(h),
    copyrightYear,
    contactPageUrl,
    lang: clean(h.match(/<html[^>]+lang\s*=\s*["']([^"']+)["']/i)?.[1], 10),
    hasStructuredData,
  };
}

// ─── robots.txt ──────────────────────────────────────────────────────────────
type RobotsGroup = { agents: string[]; rules: Array<{ allow: boolean; path: string }> };

export function parseRobots(txt: string): RobotsGroup[] {
  const groups: RobotsGroup[] = [];
  let current: RobotsGroup | null = null;
  let lastWasAgent = false;
  for (const raw of txt.split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, "").trim();
    if (!line) continue;
    const idx = line.indexOf(":");
    if (idx < 0) continue;
    const key = line.slice(0, idx).trim().toLowerCase();
    const value = line.slice(idx + 1).trim();
    if (key === "user-agent") {
      if (!current || !lastWasAgent) {
        current = { agents: [], rules: [] };
        groups.push(current);
      }
      current.agents.push(value.toLowerCase());
      lastWasAgent = true;
    } else if (key === "allow" || key === "disallow") {
      lastWasAgent = false;
      if (!current) continue;
      if (key === "disallow" && value === "") continue;
      current.rules.push({ allow: key === "allow", path: value });
    } else {
      lastWasAgent = false;
    }
  }
  return groups;
}

function ruleMatches(path: string, rule: string): boolean {
  const anchored = rule.endsWith("$");
  const pattern = (anchored ? rule.slice(0, -1) : rule)
    .split("*")
    .map((p) => p.replace(/[.+?^${}()|[\]\\]/g, "\\$&"))
    .join(".*");
  return new RegExp(`^${pattern}${anchored ? "$" : ""}`).test(path);
}

/** Règle la plus spécifique (la plus longue) gagnante, Allow l'emportant à égalité (RFC 9309). */
export function isAllowedByRobots(groups: RobotsGroup[], userAgentToken: string, path: string): boolean {
  const token = userAgentToken.toLowerCase();
  const specific = groups.filter((g) => g.agents.some((a) => a !== "*" && token.includes(a)));
  const applicable = specific.length ? specific : groups.filter((g) => g.agents.includes("*"));
  let best: { allow: boolean; len: number } | null = null;
  for (const g of applicable) {
    for (const r of g.rules) {
      if (!ruleMatches(path, r.path)) continue;
      const len = r.path.length;
      if (!best || len > best.len || (len === best.len && r.allow)) best = { allow: r.allow, len };
    }
  }
  return best ? best.allow : true;
}

// ─── Synthèse lisible ───────────────────────────────────────────────────────
export type AuditFinding = { code: string; label: string; severity?: "high" | "medium" | "low" };

export function summarizeAudit(
  s: HtmlSignals,
  m: { https: boolean; responseMs: number; pageBytes: number },
  now = new Date(),
): { positives: AuditFinding[]; issues: AuditFinding[] } {
  const positives: AuditFinding[] = [];
  const issues: AuditFinding[] = [];
  if (m.https) positives.push({ code: "https", label: "Connexion sécurisée (HTTPS)" });
  else issues.push({ code: "no_https", label: "Site non sécurisé (pas de HTTPS)", severity: "high" });
  if (s.hasViewport) positives.push({ code: "viewport", label: "Balise d'affichage mobile présente" });
  else issues.push({ code: "no_viewport", label: "Pas de balise d'affichage mobile : site probablement non adapté aux smartphones", severity: "high" });
  if (m.responseMs <= 1500) positives.push({ code: "fast", label: `Réponse rapide du serveur (${m.responseMs} ms)` });
  else if (m.responseMs > 3500) issues.push({ code: "slow", label: `Réponse lente du serveur (${(m.responseMs / 1000).toFixed(1)} s)`, severity: "medium" });
  if (s.title && s.title.length >= 10) positives.push({ code: "title", label: "Titre de page renseigné" });
  else issues.push({ code: "no_title", label: "Titre de page absent ou trop court", severity: "medium" });
  if (s.metaDescription && s.metaDescription.length >= 50) positives.push({ code: "meta", label: "Description pour les moteurs de recherche présente" });
  else issues.push({ code: "no_meta", label: "Description pour les moteurs de recherche absente ou trop courte", severity: "medium" });
  if (s.h1Count === 1) positives.push({ code: "h1", label: "Titre principal (H1) unique" });
  else if (s.h1Count === 0) issues.push({ code: "no_h1", label: "Aucun titre principal (H1)", severity: "low" });
  else issues.push({ code: "multi_h1", label: `${s.h1Count} titres principaux (H1) sur la page`, severity: "low" });
  if (s.hasContactForm) positives.push({ code: "form", label: "Formulaire de contact détecté" });
  else issues.push({ code: "no_form", label: "Aucun formulaire de contact détecté sur les pages analysées", severity: "low" });
  if (s.phones.length || s.emails.length) positives.push({ code: "contacts", label: "Coordonnées visibles" });
  else issues.push({ code: "no_contacts", label: "Aucune coordonnée (téléphone, e-mail) visible", severity: "medium" });
  if (s.socials.length) positives.push({ code: "socials", label: `Liens vers ${s.socials.length} réseau(x) social(aux)` });
  else issues.push({ code: "no_socials", label: "Aucun lien vers les réseaux sociaux", severity: "low" });
  if (s.hasLocalInfo) positives.push({ code: "local", label: "Informations locales (adresse ou horaires) présentes" });
  else issues.push({ code: "no_local", label: "Pas d'adresse ni d'horaires détectés", severity: "low" });
  if (s.copyrightYear && s.copyrightYear <= now.getFullYear() - 4) {
    issues.push({ code: "old_copyright", label: `Mention de copyright ancienne (${s.copyrightYear}) : site peut-être non mis à jour`, severity: "medium" });
  }
  if (m.pageBytes > 4_000_000) issues.push({ code: "heavy", label: "Page très lourde", severity: "low" });
  return { positives, issues };
}
