"use client";
import { useEffect, useSyncExternalStore } from "react";
import { CloudOff } from "lucide-react";
import { DRAFT_EVENT, readDrafts } from "@/lib/drafts";
import { Button } from "../ui/button";
import { Mark } from "./logo";
const sub = (f: () => void) => { window.addEventListener(DRAFT_EVENT, f); return () => window.removeEventListener(DRAFT_EVENT, f); };
export function OfflinePage() {
  const n = useSyncExternalStore(sub, () => Object.keys(readDrafts()).length, () => 0);
  useEffect(() => { const f = () => window.location.reload(); window.addEventListener("online", f); return () => window.removeEventListener("online", f); }, []);
  return <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-6"><Mark className="mb-8" /><CloudOff className="mb-3 size-5 text-muted" aria-hidden /><h1 className="text-xl font-semibold text-navy">Pas de connexion</h1><p className="mt-2 text-ink-2">Vos données ne sont pas conservées sur cet appareil : cette page a besoin du réseau. Elle se rechargera dès son retour.</p>{n > 0 && <p className="mt-3 text-ink-2">{n > 1 ? `${n} comptes rendus rédigés` : "Un compte rendu rédigé"} sur cet appareil {n > 1 ? "seront envoyés" : "sera envoyé"} à ce moment-là.</p>}<Button className="mt-6 self-start" onClick={() => window.location.reload()}>Réessayer</Button></main>;
}
