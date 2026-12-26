import type { Metadata } from "next";
import Link from "next/link";
import { Accept } from "@/components/auth/forms";
import { createClient } from "@/lib/supabase/server";
import { ROLE, type Role } from "@/lib/constants";
export const metadata: Metadata = { title: "Invitation", referrer: "no-referrer" };
const WHY: Record<string, string> = { acceptee: "Cette invitation a déjà été acceptée. Connectez-vous pour ouvrir l’espace.", revoquee: "Cette invitation a été annulée ou remplacée par une plus récente.", expiree: "Cette invitation a expiré. Demandez-en une nouvelle à votre agence." };
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params; const db = await createClient();
  const [{ data }, { data: c }] = await Promise.all([db.rpc("invitation_preview", { p_token: token }), db.auth.getClaims()]); const i = data?.[0];
  if (!i || i.state !== "valide") return <><h1 className="text-2xl font-semibold text-navy">Invitation non valable</h1><p className="mt-2 text-ink-2">{WHY[i?.state ?? ""] ?? "Le lien est incomplet ou incorrect. Vérifiez qu’il a été copié en entier."}</p><p className="mt-6"><Link href="/connexion" className="font-medium text-brand-ink">Aller à la connexion</Link></p></>;
  return <Accept token={token} org={i.organization_name} role={ROLE[i.role as Role]} email={i.email} me={(c?.claims?.email as string | undefined)?.toLowerCase() ?? null} />;
}
