"use client";
import { useTransition } from "react";
import { Building2 } from "lucide-react";
import { toast, Toaster } from "sonner";
import { signOut, switchOrganization } from "@/lib/actions/account";
/** Une personne peut travailler dans plusieurs agences : elle n'est jamais bloquée sur un espace à activer. */
export function AutresEspaces({ liste }: { liste: { id: string; name: string }[] }) {
  const [occupe, demarrer] = useTransition(); const ouvrir = (id: string) => demarrer(async () => { const r = await switchOrganization(id); if (r.ok) window.location.assign("/tableau-de-bord"); else toast.error(r.error); });
  return <div className="mt-10 border-t border-line pt-6"><Toaster position="top-center" /><p className="mb-3 text-corps font-medium text-navy">Vous travaillez aussi dans</p><ul className="space-y-2">{liste.map((m) => <li key={m.id}><button type="button" disabled={occupe} onClick={() => ouvrir(m.id)} className="flex min-h-12 w-full items-center gap-3 rounded-lg border border-line-2 bg-white px-4 text-left text-corps font-medium text-ink hover:bg-canvas disabled:opacity-60"><Building2 className="size-[18px] text-muted" aria-hidden />{m.name}</button></li>)}</ul></div>;
}
export const SeDeconnecter = ({ email }: { email: string }) => <span className="flex items-center justify-end gap-3"><span className="min-w-0 truncate max-lg:hidden">{email}</span><button type="button" onClick={() => void signOut()} className="min-h-10 whitespace-nowrap font-medium text-brand-ink hover:underline">Se déconnecter</button></span>;
