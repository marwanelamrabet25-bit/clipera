"use client";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { CloudOff, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { saveVisitReport } from "@/lib/actions/records";
import { DRAFT_EVENT, dropDraft, readDrafts } from "@/lib/drafts";
import { Button } from "../ui/button";

const sub = (f: () => void) => { window.addEventListener("online", f); window.addEventListener("offline", f); return () => { window.removeEventListener("online", f); window.removeEventListener("offline", f); }; };
export const useOnline = () => useSyncExternalStore(sub, () => navigator.onLine, () => true);
const subD = (f: () => void) => { window.addEventListener(DRAFT_EVENT, f); window.addEventListener("storage", f); return () => { window.removeEventListener(DRAFT_EVENT, f); window.removeEventListener("storage", f); }; };

/** Bandeau hors ligne et envoi des comptes rendus en attente. Un brouillon n'est retiré qu'après confirmation du serveur. */
export function OfflineSync() {
  const online = useOnline(); const waiting = useSyncExternalStore(subD, () => Object.values(readDrafts()).filter((d) => d.ready).length, () => 0); const [busy, setBusy] = useState(false); const router = useRouter();
  const flush = useCallback(async () => {
    setBusy(true); let ok = 0;
    for (const d of Object.values(readDrafts()).filter((x) => x.ready)) { try { const r = await saveVisitReport(d.report, d.followUp); if (r.ok) { dropDraft(d.visit_id); ok++; } else { toast.error(`${d.title} : ${r.error}`); } } catch { break; } }
    setBusy(false); if (ok) { toast.success(ok > 1 ? `${ok} comptes rendus synchronisés` : "Compte rendu synchronisé"); router.refresh(); }
  }, [router]);
  useEffect(() => { if (online && Object.values(readDrafts()).some((d) => d.ready)) { const t = setTimeout(() => void flush(), 800); return () => clearTimeout(t); } }, [online, flush]);
  useEffect(() => { if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {}); }, []);
  if (online && !waiting) return null;
  return (
    <div role="status" className="no-print fixed inset-x-3 bottom-[72px] z-40 mx-auto flex max-w-md items-center gap-3 rounded-lg bg-navy px-4 py-3 text-sm text-white shadow-pop md:bottom-4">
      <CloudOff className="size-4 shrink-0" aria-hidden /><p className="flex-1">{waiting ? `${waiting > 1 ? `${waiting} comptes rendus` : "1 compte rendu"} sur cet appareil, pas encore synchronisé${waiting > 1 ? "s" : ""}.` : "Vous êtes hors ligne. Les informations affichées peuvent ne plus être à jour."}</p>
      {online && <Button size="sm" loading={busy} onClick={() => void flush()}>{!busy && <RefreshCw />}Envoyer</Button>}
    </div>
  );
}
