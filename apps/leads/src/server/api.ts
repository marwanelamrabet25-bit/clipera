import "server-only";
import { NextResponse } from "next/server";
import { z } from "zod";
import { checkMembership, type Member } from "./auth";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

/** Enveloppe des Route Handlers : authentification + appartenance vérifiées, erreurs structurées. */
export function route<Ctx = unknown>(handler: (req: Request, member: Member, ctx: Ctx) => Promise<Response | unknown>) {
  return async (req: Request, ctx: Ctx): Promise<Response> => {
    const check = await checkMembership();
    if (!check.ok) {
      return NextResponse.json(
        { error: { code: check.reason, message: check.reason === "signed_out" ? "Session expirée : reconnectez-vous." : "Accès non autorisé." } },
        { status: check.reason === "signed_out" ? 401 : 403 },
      );
    }
    try {
      const out = await handler(req, check.member, ctx);
      return out instanceof Response ? out : NextResponse.json(out ?? { ok: true });
    } catch (e) {
      if (e instanceof ApiError) return NextResponse.json({ error: { code: e.code, message: e.message } }, { status: e.status });
      if (e instanceof z.ZodError) {
        return NextResponse.json(
          { error: { code: "invalid_input", message: e.issues[0]?.message ?? "Données invalides.", issues: e.issues.slice(0, 10) } },
          { status: 400 },
        );
      }
      console.error("[api]", e instanceof Error ? e.message : "erreur inconnue");
      return NextResponse.json({ error: { code: "internal", message: "Erreur interne." } }, { status: 500 });
    }
  };
}

export async function readJson<T extends z.ZodType>(req: Request, schema: T): Promise<z.infer<T>> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw new ApiError(400, "invalid_json", "Corps de requête JSON invalide.");
  }
  return schema.parse(body);
}

export function dbError(e: { message: string; code?: string } | null, fallback = "Opération impossible."): never {
  if (e?.code === "42501") throw new ApiError(403, "forbidden", "Action non autorisée.");
  if (e?.code === "23505") throw new ApiError(409, "conflict", "Cet élément existe déjà.");
  if (e?.message === "prospect_do_not_contact") throw new ApiError(409, "do_not_contact", "Ce contact est marqué « Ne plus contacter » : aucune relance possible.");
  throw new ApiError(500, "db_error", fallback);
}
