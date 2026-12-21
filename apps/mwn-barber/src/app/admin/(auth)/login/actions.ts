"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createSessionClient } from "@/lib/supabase/server";
import { allow } from "@/lib/rate-limit";
import { clientIp } from "@/lib/request";
import { ipFingerprint } from "@/lib/tokens";

export type LoginState = { error: string | null; email?: string };

const schema = z.object({ email: z.email(), password: z.string().min(1).max(200) });

/** Chemin de retour accepté uniquement s'il reste dans l'espace /admin. */
function safeNext(value: FormDataEntryValue | null): string {
  const s = typeof value === "string" ? value : "";
  return /^\/admin(\/[\w\-/?=&%.]*)?$/.test(s) && !s.startsWith("/admin/login") ? s : "/admin";
}

export async function signIn(_prev: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const parsed = schema.safeParse({ email, password: form.get("password") });
  if (!parsed.success) return { error: "Saisis ton e-mail et ton mot de passe.", email };

  const ip = ipFingerprint(await clientIp());
  const okIp = await allow(`login:ip:${ip}`, 10, 15 * 60);
  const okAccount = await allow(`login:acct:${email}`, 8, 15 * 60);
  if (!okIp || !okAccount) return { error: "Trop de tentatives. Réessaie dans 15 minutes.", email };

  const supabase = await createSessionClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error || !data.user) return { error: "E-mail ou mot de passe incorrect.", email };

  const { data: admin } = await supabase.from("admins").select("user_id").eq("user_id", data.user.id).maybeSingle();
  if (!admin) {
    await supabase.auth.signOut();
    return { error: "Ce compte n'a pas accès à l'administration.", email };
  }
  redirect(safeNext(form.get("suite")));
}
