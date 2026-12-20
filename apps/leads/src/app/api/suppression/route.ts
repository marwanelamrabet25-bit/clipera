import { z } from "zod";
import { normalizeEmail, normalizePhone } from "@/domain/normalize/contact";
import { ApiError, dbError, readJson, route } from "@/server/api";
import { logAudit } from "@/server/crm/prospects";

const Body = z.object({
  kind: z.enum(["siret", "siren", "email", "phone", "domain"]),
  value: z.string().trim().min(3).max(320),
  reason: z.string().trim().max(300).default(""),
  // « request » : demande d'opposition reçue de la personne ou de l'entreprise.
  source: z.enum(["user", "request"]).default("user"),
});

function normalize(kind: z.infer<typeof Body>["kind"], v: string): string | null {
  switch (kind) {
    case "siret":
      return /^\d{14}$/.test(v.replace(/\s/g, "")) ? v.replace(/\s/g, "") : null;
    case "siren":
      return /^\d{9}$/.test(v.replace(/\s/g, "")) ? v.replace(/\s/g, "") : null;
    case "email":
      return normalizeEmail(v);
    case "phone":
      return normalizePhone(v);
    case "domain": {
      const d = v.toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0] ?? "";
      return /^[a-z0-9.-]+\.[a-z]{2,}$/.test(d) ? d : null;
    }
  }
}

/** Liste d'opposition : entreprises ou coordonnées à ne plus jamais collecter ni contacter. */
export const POST = route(async (req, { supabase }) => {
  const b = await readJson(req, Body);
  const value = normalize(b.kind, b.value);
  if (!value) throw new ApiError(400, "invalid_input", "Valeur invalide pour ce type.");
  const { data, error } = await supabase.from("suppression_list").insert({ kind: b.kind, value, reason: b.reason, source: b.source }).select("*").single();
  if (error) dbError(error);
  await logAudit(supabase, "suppression.added", "suppression", data.id, { kind: b.kind });
  return { entry: data };
});
