import "server-only";
import { after } from "next/server";
import { processOutbox } from "@/lib/email/outbox";
import { syncCalendars } from "@/lib/calendar/sync";
import { serviceClient } from "@/lib/supabase/service";

/**
 * Traitements de fond. Ils sont lancés :
 * - juste après chaque action (envoi immédiat des e-mails, recopie dans l'agenda) via after() ;
 * - périodiquement par /api/cron/tick (nouvelles tentatives, expirations, rappels, import des agendas).
 */
export async function runTick() {
  const db = serviceClient();
  const { data: maintenance, error } = await db.rpc("run_maintenance");
  if (error) console.error("[tick] maintenance", error.message);
  const emails = await processOutbox(25);
  const calendars = await syncCalendars().catch((e) => [{ ok: false, error: (e as Error).message }]);
  return { maintenance, emails, calendars };
}

/** Après la réponse : envoie les e-mails en file et recopie les changements dans l'agenda. */
export function kick(options: { emails?: boolean; calendar?: boolean } = { emails: true, calendar: true }) {
  after(async () => {
    try {
      if (options.emails !== false) await processOutbox(10);
      if (options.calendar !== false) await syncCalendars();
    } catch (e) {
      console.error("[kick]", (e as Error).message);
    }
  });
}
