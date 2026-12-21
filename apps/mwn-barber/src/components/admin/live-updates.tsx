"use client";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { browserClient } from "@/lib/supabase/browser";
import { useToast } from "@/components/ui/toast";

/**
 * Mise à jour en direct de l'administration.
 * - Supabase Realtime : chaque nouvelle notification (demande, confirmation, annulation…) rafraîchit l'écran.
 * - Filet de sécurité : vérification toutes les 60 s et au retour sur l'application (iPhone en veille,
 *   onglet en arrière-plan), car une connexion temps réel peut être coupée sans prévenir.
 */
export function LiveUpdates({ unread, latest }: { unread: number; latest: string | null }) {
  const router = useRouter();
  const toast = useToast();
  const known = useRef({ unread, latest });
  useEffect(() => {
    known.current = { unread, latest };
  }, [unread, latest]);

  useEffect(() => {
    const supabase = browserClient();
    const channel = supabase
      .channel("admin-notifications")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications" }, (payload: { new: unknown }) => {
        const n = payload.new as { title?: string; body?: string | null };
        if (n.title) toast.show({ tone: "info", title: n.title, description: n.body ?? undefined });
        router.refresh();
      })
      .subscribe();

    let busy = false;
    async function check() {
      if (busy || document.visibilityState !== "visible") return;
      busy = true;
      try {
        const { data } = await supabase.from("notifications").select("created_at").order("created_at", { ascending: false }).limit(1).maybeSingle();
        const newest = (data?.created_at as string | undefined) ?? null;
        if (newest && newest !== known.current.latest) router.refresh();
      } finally {
        busy = false;
      }
    }
    const timer = setInterval(check, 60_000);
    const onVisible = () => {
      if (document.visibilityState === "visible") check();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
      supabase.removeChannel(channel);
    };
  }, [router, toast]);

  return null;
}
