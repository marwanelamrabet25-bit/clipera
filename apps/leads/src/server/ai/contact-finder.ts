import "server-only";

/**
 * Recherche du téléphone (et de l'e-mail) d'une entreprise par l'IA avec l'outil de recherche web d'Anthropic.
 * Déclenchée explicitement par l'utilisateur, entreprise par entreprise. Une coordonnée n'est enregistrée que si elle
 * figure mot pour mot dans l'extrait cité d'une page consultée ; elle est enregistrée « non vérifiée », avec la page
 * source, jusqu'à confirmation par l'utilisateur. Le site éventuel est seulement proposé (jamais enregistré d'office).
 * Version « web_search_20250305 » : les résultats arrivent tels quels au modèle, ce qui garantit des citations avec
 * extrait (nécessaires à la vérification ci-dessus).
 */
import Anthropic from "@anthropic-ai/sdk";
import { extractCitedContacts, type CitedValue } from "@/domain/contact/cited";
import { formatPhone, parseWebsite } from "@/domain/normalize/contact";
import { ApiError } from "@/server/api";
import { rescoreCompany } from "@/server/companies/audit";
import type { Db } from "@/server/supabase/server";
import { aiConfig, AiError, mapAnthropicError } from "./provider";

export type ContactFinderResult = {
  phones: CitedValue[];
  emails: CitedValue[];
  website: { url: string; sourceUrl: string } | null;
  sources: { url: string; title: string | null }[];
  answer: string;
  saved: { phones: number; emails: number };
  model: string;
  searches: number;
};

const SYSTEM = `Tu aides une agence web à joindre des commerces et artisans français (prospection B2B).
Mission : trouver le numéro de téléphone professionnel public de l'entreprise indiquée, et si possible son e-mail professionnel et son site officiel.
Cherche sur le web : site officiel, fiche d'établissement sur un annuaire ou une carte, réseaux sociaux de l'entreprise.
Règles :
- Ne donne une coordonnée que si une page consultée l'associe explicitement à CETTE entreprise (même nom ou enseigne ET même commune), et cite cette page.
- N'invente jamais, ne déduis jamais un numéro. Si tu ne trouves rien de fiable, réponds « aucun ».
- Ignore les numéros surtaxés, ceux d'autres entreprises et ceux de plateformes de mise en relation.
Réponds en français, brièvement, exactement sous cette forme :
TÉLÉPHONE : <numéro ou « aucun »>
E-MAIL : <adresse ou « aucun »>
SITE : <adresse du site officiel ou « aucun »>`;

type Company = {
  id: string;
  name: string;
  legal_name: string | null;
  siret: string | null;
  address_line: string | null;
  postal_code: string | null;
  city: string | null;
  naf_label: string | null;
  category_label: string | null;
};

function identity(c: Company): string {
  return [
    `Nom / enseigne : ${c.name}`,
    c.legal_name && c.legal_name !== c.name ? `Raison sociale : ${c.legal_name}` : null,
    c.siret ? `SIRET : ${c.siret}` : null,
    `Adresse : ${[c.address_line, c.postal_code, c.city].filter(Boolean).join(" ") || "inconnue"}`,
    c.category_label || c.naf_label ? `Activité : ${c.category_label ?? c.naf_label}` : null,
  ]
    .filter(Boolean)
    .join("\n");
}

const host = (u: string) => {
  try {
    return new URL(u).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return null;
  }
};

export async function findContactWithAi(db: Db, companyId: string): Promise<ContactFinderResult> {
  const cfg = aiConfig();
  if (!cfg) throw new AiError("not_configured", "Recherche IA non configurée : ajoutez ANTHROPIC_API_KEY dans les variables d'environnement Vercel, puis redéployez.");
  if (cfg.provider !== "anthropic") throw new AiError("not_configured", "La recherche web IA nécessite le fournisseur Anthropic (ANTHROPIC_API_KEY).");

  const { data: company } = await db.from("companies").select("*").eq("id", companyId).maybeSingle();
  if (!company) throw new ApiError(404, "not_found", "Entreprise introuvable.");
  // Opposition à la prospection : aucune recherche de coordonnées.
  const { data: blocked } = await db.from("prospects").select("id").eq("company_id", companyId).eq("do_not_contact", true).limit(1);
  if (company.commercial_opposition || blocked?.length) throw new ApiError(409, "do_not_contact", "Entreprise opposée à la prospection ou marquée « Ne plus contacter » : aucune recherche de coordonnées.");
  const c = company as unknown as Company;

  const client = new Anthropic({ apiKey: cfg.apiKey, maxRetries: 1, timeout: 100_000 });
  const messages: Anthropic.Beta.Messages.BetaMessageParam[] = [{ role: "user", content: `Entreprise à joindre :\n${identity(c)}` }];
  const blocks: Anthropic.Beta.Messages.BetaContentBlock[] = [];
  let model: string = cfg.model;
  let searches = 0;
  const started = Date.now();
  try {
    // Reprise des tours mis en pause par la boucle serveur (pause_turn), bornée en nombre et en temps.
    for (let turn = 0; turn < 3; turn++) {
      const res = await client.beta.messages.create({
        model: cfg.model,
        max_tokens: 8000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: { effort: cfg.effort },
        system: SYSTEM,
        tools: [{ type: "web_search_20250305", name: "web_search", max_uses: 5, user_location: { type: "approximate", country: "FR", city: c.city ?? undefined, timezone: "Europe/Paris" } }],
        messages,
      });
      model = res.model;
      searches += res.usage.server_tool_use?.web_search_requests ?? 0;
      blocks.push(...res.content);
      if (res.stop_reason === "refusal") throw new AiError("refused", "Le modèle a décliné cette recherche.");
      if (res.stop_reason !== "pause_turn" || Date.now() - started > 80_000) break;
      messages.push({ role: "assistant", content: res.content });
    }
  } catch (e) {
    if (e instanceof AiError) throw e;
    mapAnthropicError(e);
  }

  const cited = extractCitedContacts(blocks);
  const answer = blocks
    .filter((b): b is Anthropic.Beta.Messages.BetaTextBlock => b.type === "text")
    .map((b) => b.text)
    .join("")
    .trim()
    .slice(0, 600);

  // Site proposé : seulement si une page citée est sur ce même site.
  let website: ContactFinderResult["website"] = null;
  const siteLine = /SITE\s*:\s*(\S+)/i.exec(answer)?.[1]?.replace(/[)\].,;]+$/, "");
  const parsed = siteLine && !/aucun/i.test(siteLine) ? parseWebsite(siteLine) : null;
  if (parsed?.kind === "site") {
    const h = host(parsed.url);
    const src = cited.sources.find((s) => host(s.url) === h);
    if (h && src) website = { url: parsed.url, sourceUrl: src.url };
  }

  const saved = { phones: 0, emails: 0 };
  const label = "Recherche web (IA)";
  for (const p of cited.phones.slice(0, 3)) {
    const { error } = await db
      .from("company_contacts")
      .upsert({ company_id: c.id, kind: "phone", value: formatPhone(p.value), value_normalized: p.value, label, source: "web_search", source_url: p.sourceUrl, confidence: "medium", status: "unverified" }, { onConflict: "company_id,kind,value_normalized", ignoreDuplicates: true });
    if (!error) saved.phones++;
  }
  for (const e of cited.emails.slice(0, 3)) {
    const { error } = await db
      .from("company_contacts")
      .upsert({ company_id: c.id, kind: "email", value: e.value, value_normalized: e.value, label, source: "web_search", source_url: e.sourceUrl, confidence: "medium", status: "unverified" }, { onConflict: "company_id,kind,value_normalized", ignoreDuplicates: true });
    if (!error) saved.emails++;
  }
  const patch: { phone?: string; email?: string } = {};
  if (!company.phone && cited.phones[0]) patch.phone = cited.phones[0].value;
  if (!company.email && cited.emails[0]) patch.email = cited.emails[0].value;
  if (patch.phone || patch.email) await rescoreCompany(db, company, undefined, patch);

  return { phones: cited.phones, emails: cited.emails, website, sources: cited.sources.slice(0, 8), answer, saved, model, searches };
}
