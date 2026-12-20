import "server-only";

/**
 * Analyse du site officiel d'une entreprise.
 *  - robots.txt consulté et respecté avant toute page (RFC 9309) ;
 *  - 3 requêtes maximum par site (robots.txt, accueil, page contact) ;
 *  - protection SSRF : seules des adresses IP publiques, ports 80/443, sont contactées — la vérification
 *    est faite au moment de la connexion (pas seulement avant), redirections revalidées une à une ;
 *  - délai de 10 s et 1,5 Mo maximum par page ; aucun script exécuté, aucun formulaire soumis.
 */
import { lookup as dnsLookup, type LookupAddress } from "node:dns";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import zlib from "node:zlib";
import { analyzeHtml, isAllowedByRobots, parseRobots, summarizeAudit, type AuditFinding, type HtmlSignals } from "@/domain/providers/html-audit";
import { USER_AGENT } from "./http";

const ROBOTS_TOKEN = "WebLeadsIntelligence";
const MAX_BYTES = 1_500_000;
const TIMEOUT_MS = 10_000;
const MAX_REDIRECTS = 4;

// ─── Adresses autorisées ─────────────────────────────────────────────────────
export function isPublicIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number) as [number, number, number, number];
    if (a === 0 || a === 10 || a === 127 || a >= 224) return false;
    if (a === 100 && b >= 64 && b <= 127) return false; // CGNAT
    if (a === 169 && b === 254) return false; // lien local / métadonnées cloud
    if (a === 172 && b >= 16 && b <= 31) return false;
    if (a === 192 && (b === 168 || (b === 0 && ip.startsWith("192.0.0.")) || (b === 0 && ip.startsWith("192.0.2.")))) return false;
    if (a === 198 && (b === 18 || b === 19)) return false;
    if (a === 198 && b === 51 && ip.startsWith("198.51.100.")) return false;
    if (a === 203 && b === 0 && ip.startsWith("203.0.113.")) return false;
    return true;
  }
  if (net.isIPv6(ip)) {
    const v = ip.toLowerCase();
    if (v === "::" || v === "::1") return false;
    const mapped = v.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return isPublicIp(mapped[1]!);
    if (/^(fc|fd)/.test(v) || /^fe[89ab]/.test(v) || v.startsWith("ff") || v.startsWith("2001:db8") || v.startsWith("64:ff9b")) return false;
    return true;
  }
  return false;
}

class BlockedAddressError extends Error {
  code = "EBLOCKED";
}

// Résolution DNS contrôlée, utilisée par la connexion elle-même (empêche le « DNS rebinding »).
function safeLookup(hostname: string, options: { family?: number | string; all?: boolean }, cb: (...args: unknown[]) => void) {
  dnsLookup(hostname, { family: options.family === "IPv6" ? 6 : options.family === "IPv4" ? 4 : (options.family as number) || 0, all: true }, (err, addresses) => {
    if (err) return cb(err);
    const list = addresses as LookupAddress[];
    if (!list.length || list.some((a) => !isPublicIp(a.address))) return cb(new BlockedAddressError("Adresse non publique refusée."));
    if (options.all) return cb(null, list);
    return cb(null, list[0]!.address, list[0]!.family);
  });
}

type FetchedPage = {
  status: number;
  finalUrl: string;
  contentType: string;
  body: string;
  bytes: number;
  responseMs: number;
  truncated: boolean;
};

class FetchFailure extends Error {
  constructor(
    readonly code: "timeout" | "dns" | "blocked_address" | "tls" | "refused" | "too_many_redirects" | "bad_url" | "network",
    message: string,
  ) {
    super(message);
  }
}

function decodeBody(buf: Buffer, contentType: string): string {
  const charset = contentType.match(/charset=([^;]+)/i)?.[1]?.trim().toLowerCase();
  const sniff = buf.subarray(0, 2048).toString("latin1").match(/<meta[^>]+charset=["']?([a-z0-9-]+)/i)?.[1]?.toLowerCase();
  const enc = charset || sniff || "utf-8";
  try {
    return new TextDecoder(enc === "iso-8859-1" || enc === "latin1" ? "windows-1252" : enc).decode(buf);
  } catch {
    return buf.toString("utf8");
  }
}

function fetchOnce(url: URL, maxBytes: number): Promise<{ status: number; headers: http.IncomingHttpHeaders; body: Buffer; truncated: boolean }> {
  return new Promise((resolve, reject) => {
    const mod = url.protocol === "https:" ? https : http;
    const req = mod.request(
      url,
      {
        method: "GET",
        lookup: safeLookup as unknown as net.LookupFunction,
        headers: {
          "User-Agent": USER_AGENT,
          Accept: "text/html,application/xhtml+xml;q=0.9,text/plain;q=0.5",
          "Accept-Language": "fr-FR,fr;q=0.9",
          "Accept-Encoding": "gzip, deflate, br",
        },
        timeout: TIMEOUT_MS,
      },
      (res) => {
        const enc = String(res.headers["content-encoding"] || "").toLowerCase();
        const stream =
          enc === "gzip" ? res.pipe(zlib.createGunzip()) : enc === "br" ? res.pipe(zlib.createBrotliDecompress()) : enc === "deflate" ? res.pipe(zlib.createInflate()) : res;
        const chunks: Buffer[] = [];
        let size = 0;
        let truncated = false;
        stream.on("data", (c: Buffer) => {
          size += c.length;
          if (size > maxBytes) {
            truncated = true;
            chunks.push(c.subarray(0, Math.max(0, c.length - (size - maxBytes))));
            req.destroy();
            stream.destroy();
            resolve({ status: res.statusCode ?? 0, headers: res.headers, body: Buffer.concat(chunks), truncated });
            return;
          }
          chunks.push(c);
        });
        stream.on("end", () => resolve({ status: res.statusCode ?? 0, headers: res.headers, body: Buffer.concat(chunks), truncated }));
        stream.on("error", (e) => (truncated ? undefined : reject(e)));
      },
    );
    const hardTimeout = setTimeout(() => req.destroy(new FetchFailure("timeout", "Délai dépassé.")), TIMEOUT_MS + 2000);
    req.on("timeout", () => req.destroy(new FetchFailure("timeout", "Délai dépassé.")));
    req.on("error", (e: NodeJS.ErrnoException) => {
      clearTimeout(hardTimeout);
      if (e instanceof FetchFailure) return reject(e);
      if (e instanceof BlockedAddressError || e.code === "EBLOCKED") return reject(new FetchFailure("blocked_address", "Adresse non publique refusée."));
      if (e.code === "ENOTFOUND" || e.code === "EAI_AGAIN") return reject(new FetchFailure("dns", "Nom de domaine introuvable."));
      if (e.code === "ECONNREFUSED" || e.code === "ECONNRESET") return reject(new FetchFailure("refused", "Connexion refusée par le serveur."));
      if (/CERT|SSL|TLS/i.test(e.code ?? "") || /certificate|ssl/i.test(e.message)) return reject(new FetchFailure("tls", "Certificat de sécurité invalide."));
      reject(new FetchFailure("network", "Site injoignable."));
    });
    req.on("close", () => clearTimeout(hardTimeout));
    req.end();
  });
}

function validateUrl(raw: string): URL {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    throw new FetchFailure("bad_url", "Adresse de site invalide.");
  }
  if (!/^https?:$/.test(u.protocol) || u.username || u.password) throw new FetchFailure("bad_url", "Adresse de site non prise en charge.");
  if (u.port && u.port !== "80" && u.port !== "443") throw new FetchFailure("bad_url", "Port non autorisé.");
  if (!u.hostname.includes(".") && !u.hostname.includes(":")) throw new FetchFailure("bad_url", "Hôte non public.");
  if (/\.(local|internal|localhost|lan|home|corp)$/i.test(u.hostname)) throw new FetchFailure("bad_url", "Hôte non public.");
  // Une adresse IP littérale ne passe pas par la résolution DNS contrôlée : vérification directe.
  const literal = u.hostname.replace(/^\[|\]$/g, "");
  if (net.isIP(literal) && !isPublicIp(literal)) throw new FetchFailure("blocked_address", "Adresse non publique refusée.");
  return u;
}

export async function fetchPage(raw: string, maxBytes = MAX_BYTES): Promise<FetchedPage> {
  let url = validateUrl(raw);
  const started = Date.now();
  for (let i = 0; i <= MAX_REDIRECTS; i++) {
    const res = await fetchOnce(url, maxBytes);
    if (res.status >= 300 && res.status < 400 && res.headers.location) {
      url = validateUrl(new URL(String(res.headers.location), url).toString());
      continue;
    }
    const contentType = String(res.headers["content-type"] || "");
    return {
      status: res.status,
      finalUrl: url.toString(),
      contentType,
      body: decodeBody(res.body, contentType),
      bytes: res.body.length,
      responseMs: Date.now() - started,
      truncated: res.truncated,
    };
  }
  throw new FetchFailure("too_many_redirects", "Trop de redirections.");
}

// ─── Analyse ─────────────────────────────────────────────────────────────────
export type WebsiteAudit = {
  url: string;
  finalUrl: string | null;
  analyzedAt: string;
  outcome: "ok" | "unreachable" | "blocked_by_robots" | "error";
  httpStatus: number | null;
  https: boolean | null;
  responseMs: number | null;
  pageBytes: number | null;
  signals: HtmlSignals | null;
  pagesAnalyzed: number;
  positives: AuditFinding[];
  issues: AuditFinding[];
  errorCode: string | null;
  errorMessage: string | null;
};

const failed = (url: string, outcome: WebsiteAudit["outcome"], code: string, message: string, status: number | null = null): WebsiteAudit => ({
  url,
  finalUrl: null,
  analyzedAt: new Date().toISOString(),
  outcome,
  httpStatus: status,
  https: null,
  responseMs: null,
  pageBytes: null,
  signals: null,
  pagesAnalyzed: 0,
  positives: [],
  issues: [],
  errorCode: code,
  errorMessage: message,
});

async function robotsFor(origin: string): Promise<{ allow: (path: string) => boolean } | { error: WebsiteAudit["outcome"]; code: string; message: string; status?: number }> {
  try {
    const r = await fetchPage(`${origin}/robots.txt`, 300_000);
    if (r.status >= 500) return { error: "unreachable", code: `http_${r.status}`, message: `Le serveur répond en erreur (HTTP ${r.status}).`, status: r.status };
    if (r.status >= 400 || !/text\/plain|^$/i.test(r.contentType.split(";")[0] ?? "")) return { allow: () => true };
    const groups = parseRobots(r.body);
    return { allow: (path: string) => isAllowedByRobots(groups, ROBOTS_TOKEN, path) };
  } catch (e) {
    const f = e instanceof FetchFailure ? e : new FetchFailure("network", "Site injoignable.");
    return { error: f.code === "blocked_address" || f.code === "bad_url" ? "error" : "unreachable", code: f.code, message: f.message };
  }
}

export async function analyzeWebsite(rawUrl: string): Promise<WebsiteAudit> {
  let start: URL;
  try {
    start = validateUrl(/^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`);
  } catch (e) {
    return failed(rawUrl, "error", "bad_url", e instanceof Error ? e.message : "Adresse invalide.");
  }
  const robots = await robotsFor(start.origin);
  if ("error" in robots) return failed(start.toString(), robots.error, robots.code, robots.message, robots.status ?? null);
  if (!robots.allow(start.pathname || "/")) {
    return failed(start.toString(), "blocked_by_robots", "robots_disallow", "Le fichier robots.txt du site n'autorise pas l'analyse automatique : analyse non effectuée.");
  }

  let home: FetchedPage;
  try {
    home = await fetchPage(start.toString());
  } catch (e) {
    const f = e instanceof FetchFailure ? e : new FetchFailure("network", "Site injoignable.");
    return failed(start.toString(), f.code === "blocked_address" || f.code === "bad_url" ? "error" : "unreachable", f.code, f.message);
  }
  if (home.status >= 400) return failed(start.toString(), "unreachable", `http_${home.status}`, `Le site répond avec une erreur (HTTP ${home.status}).`, home.status);
  if (!/html/i.test(home.contentType)) return failed(start.toString(), "error", "not_html", "La page d'accueil n'est pas une page HTML.", home.status);

  const signals = analyzeHtml(home.body, home.finalUrl);
  let pages = 1;

  // Page contact (même site, autorisée par robots.txt) : coordonnées et formulaire.
  if (signals.contactPageUrl) {
    try {
      const cu = new URL(signals.contactPageUrl);
      if (cu.hostname === new URL(home.finalUrl).hostname && robots.allow(cu.pathname)) {
        const contact = await fetchPage(cu.toString());
        if (contact.status < 400 && /html/i.test(contact.contentType)) {
          const cs = analyzeHtml(contact.body, contact.finalUrl);
          pages++;
          signals.hasContactForm ||= cs.hasContactForm;
          signals.phones = [...new Set([...signals.phones, ...cs.phones])].slice(0, 10);
          signals.emails = [...new Set([...signals.emails, ...cs.emails])].slice(0, 10);
          signals.hasLocalInfo ||= cs.hasLocalInfo;
          for (const s of cs.socials) if (!signals.socials.some((x) => x.network === s.network)) signals.socials.push(s);
        }
      }
    } catch {
      // La page d'accueil a été analysée ; l'échec de la page contact n'invalide pas l'analyse.
    }
  }

  const isHttps = home.finalUrl.startsWith("https://");
  const { positives, issues } = summarizeAudit(signals, { https: isHttps, responseMs: home.responseMs, pageBytes: home.bytes });
  return {
    url: start.toString(),
    finalUrl: home.finalUrl,
    analyzedAt: new Date().toISOString(),
    outcome: "ok",
    httpStatus: home.status,
    https: isHttps,
    responseMs: home.responseMs,
    pageBytes: home.bytes,
    signals,
    pagesAnalyzed: pages,
    positives,
    issues,
    errorCode: null,
    errorMessage: null,
  };
}
