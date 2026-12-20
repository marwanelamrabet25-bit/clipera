import { z } from "zod";
import { MessageRequest } from "@/domain/messages/options";
import { generateTemplateMessage, messageWarnings } from "@/domain/messages/templates";
import { ApiError, dbError, readJson, route } from "@/server/api";
import { loadCompanyContext } from "@/server/ai/context";
import { MessageOutput, messagePrompt, systemPrompt } from "@/server/ai/prompts";
import { aiStatus, generateStructured } from "@/server/ai/provider";
import { runAi } from "@/server/ai/run";

export const maxDuration = 120;

const Body = z.object({
  companyId: z.uuid(),
  request: MessageRequest,
  engine: z.enum(["auto", "ai", "template"]).default("auto"),
  parentId: z.uuid().optional(),
});

/**
 * Génère un message (brouillon) : IA si configurée, sinon modèles par secteur.
 * Rien n'est envoyé : l'utilisateur copie, modifie, enregistre et marque « envoyé » lui-même.
 */
export const POST = route(async (req, { supabase, id: userId }) => {
  const body = await readJson(req, Body);
  const ctx = await loadCompanyContext(supabase, body.companyId, userId);
  if (ctx.facts.doNotContact) throw new ApiError(409, "do_not_contact", "Cette entreprise est marquée « Ne plus contacter » ou opposée à la prospection : aucun message ne peut être préparé.");

  const useAi = body.engine === "ai" || (body.engine === "auto" && aiStatus().configured);
  const warnings = messageWarnings(ctx.facts, body.request, ctx.sender);
  let subject: string | null;
  let text: string;
  let factsUsed: string[];
  let hypotheses: string[] = [];
  let provider: string | null = null;
  let model: string | null = null;
  let allWarnings = warnings;

  if (useAi) {
    const r = await runAi(() =>
      generateStructured(MessageOutput, { system: systemPrompt(ctx.sender.agencyName), prompt: messagePrompt(ctx.facts, body.request, ctx.sender, warnings), maxTokens: 8000 }),
    );
    subject = body.request.channel === "email" ? (r.output.subject?.trim() || null) : null;
    text = r.output.body.trim();
    factsUsed = r.output.factsUsed;
    hypotheses = r.output.hypotheses;
    provider = r.provider;
    model = r.model;
  } else {
    const m = generateTemplateMessage(ctx.facts, body.request, ctx.sender);
    subject = m.subject;
    text = m.body;
    factsUsed = m.factsUsed;
    allWarnings = m.warnings;
  }
  if (!text) throw new ApiError(502, "ai_invalid_output", "Le message généré est vide. Réessayez.");

  const { data, error } = await supabase
    .from("ai_messages")
    .insert({
      company_id: body.companyId,
      prospect_id: ctx.prospectId,
      channel: body.request.channel,
      service: body.request.service,
      tone: body.request.tone,
      length: body.request.length,
      objective: body.request.objective,
      purpose: body.request.purpose,
      subject,
      body: text.slice(0, 8000),
      generator: useAi ? "ai" : "template",
      provider,
      model,
      status: "draft",
      parent_id: body.parentId ?? null,
    })
    .select("*")
    .single();
  if (error) dbError(error);
  return { message: data, factsUsed, hypotheses, warnings: allWarnings };
});
