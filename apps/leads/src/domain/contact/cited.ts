/**
 * Extraction des coordonnées d'une réponse d'IA avec recherche web. Une valeur n'est retenue que si elle figure à la
 * fois dans la réponse ET dans l'extrait cité d'une page consultée (citation) : jamais de numéro sans source.
 */
import { isSpecialRatePhone, normalizeEmail, normalizePhone } from "@/domain/normalize/contact";

export type CitedBlock = {
  type: string;
  text?: string;
  citations?: Array<{ type: string; url?: string; title?: string | null; cited_text?: string }> | null;
};

export type CitedValue = { value: string; sourceUrl: string; sourceTitle: string | null };
export type CitedContacts = { phones: CitedValue[]; emails: CitedValue[]; sources: { url: string; title: string | null }[] };

const PHONE_RE = /(?:\+33|0033)\s*\(?0?\)?\s*[1-9](?:[\s.\-]*\d{2}){4}|\b0[1-9](?:[\s.\-]*\d{2}){4}\b/g;
const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,24}/gi;

export function phonesIn(text: string): string[] {
  const out = new Set<string>();
  for (const m of text.matchAll(PHONE_RE)) {
    const p = normalizePhone(m[0]);
    if (p && !isSpecialRatePhone(p)) out.add(p);
  }
  return [...out];
}

export function emailsIn(text: string): string[] {
  const out = new Set<string>();
  for (const m of text.matchAll(EMAIL_RE)) {
    const e = normalizeEmail(m[0]);
    if (e) out.add(e);
  }
  return [...out];
}

export function extractCitedContacts(blocks: CitedBlock[]): CitedContacts {
  const phones = new Map<string, CitedValue>();
  const emails = new Map<string, CitedValue>();
  const sources = new Map<string, { url: string; title: string | null }>();
  for (const b of blocks) {
    if (b.type !== "text" || !b.text) continue;
    const cites = (b.citations ?? []).filter((c) => c.type === "web_search_result_location" && c.url && /^https?:\/\//.test(c.url) && c.cited_text);
    if (!cites.length) continue;
    const claimedPhones = phonesIn(b.text);
    const claimedEmails = emailsIn(b.text);
    for (const c of cites) {
      sources.set(c.url!, { url: c.url!, title: c.title ?? null });
      const citedPhones = phonesIn(c.cited_text!);
      for (const p of claimedPhones) if (citedPhones.includes(p) && !phones.has(p)) phones.set(p, { value: p, sourceUrl: c.url!, sourceTitle: c.title ?? null });
      const citedEmails = emailsIn(c.cited_text!);
      for (const e of claimedEmails) if (citedEmails.includes(e) && !emails.has(e)) emails.set(e, { value: e, sourceUrl: c.url!, sourceTitle: c.title ?? null });
    }
  }
  return { phones: [...phones.values()], emails: [...emails.values()], sources: [...sources.values()] };
}
