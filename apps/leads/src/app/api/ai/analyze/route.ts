import { z } from "zod";
import { readJson, route, dbError } from "@/server/api";
import { loadCompanyContext } from "@/server/ai/context";
import { AnalysisOutput, analysisPrompt, ANALYSIS_KINDS, systemPrompt } from "@/server/ai/prompts";
import { generateStructured } from "@/server/ai/provider";
import { runAi } from "@/server/ai/run";

export const maxDuration = 120;

const Body = z.object({
  companyId: z.uuid(),
  kind: z.enum(ANALYSIS_KINDS),
  input: z.string().trim().max(6000).optional(),
});

/** Analyse IA d'une entreprise (analyse, besoins, angle, préparation de rendez-vous, résumé d'échange). */
export const POST = route(async (req, { supabase, id: userId }) => {
  const body = await readJson(req, Body);
  if (body.kind === "summary" && !body.input) throw new z.ZodError([{ code: "custom", message: "Collez le contenu de l'échange à résumer.", path: ["input"], input: body.input }]);
  const ctx = await loadCompanyContext(supabase, body.companyId, userId);
  const result = await runAi(() =>
    generateStructured(AnalysisOutput, { system: systemPrompt(ctx.sender.agencyName), prompt: analysisPrompt(body.kind, ctx.facts, body.input), maxTokens: 16000 }),
  );
  const { data, error } = await supabase
    .from("ai_analyses")
    .insert({
      company_id: body.companyId,
      prospect_id: ctx.prospectId,
      kind: body.kind,
      prompt: body.input ?? null,
      output: JSON.stringify(result.output),
      facts: ctx.facts.facts,
      provider: result.provider,
      model: result.model,
      input_tokens: result.inputTokens,
      output_tokens: result.outputTokens,
    })
    .select("id, created_at")
    .single();
  if (error) dbError(error);
  return { id: data.id, createdAt: data.created_at, kind: body.kind, output: result.output, model: result.model };
});
