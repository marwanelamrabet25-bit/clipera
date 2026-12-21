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
  const emails = await drainOutbox(35_000);
  const calendars = await syncCalendars().catch((e) => [{ ok: false, error: (e as Error).message }]);
  return { maintenance, emails, calendars };
}

/**
 * Envoie tout ce qui est prêt dans la file, par lots, dans la limite d'un temps donné
 * (une file en retard, par exemple après une panne du fournisseur, est rattrapée sans attendre la tâche planifiée).
 */
export async function drainOutbox(budgetMs: number, batch = 10) {
  const total = { sent: 0, failed: 0, skipped: 0 };
  const until = Date.now() + budgetMs;
  do {
    const r = await processOutbox(batch);
    total.sent += r.sent;
    total.failed += r.failed;
    total.skipped += r.skipped;
    if (r.sent + r.failed + r.skipped < batch) break;
  } while (Date.now() < until);
  return total;
}

/** Après la réponse : envoie les e-mails en file et recopie les changements dans l'agenda. */
export function kick(options: { emails?: boolean; calendar?: boolean } = { emails: true, calendar: true }) {
  after(async () => {
    try {
      if (options.emails !== false) await drainOutbox(15_000);
      if (options.calendar !== false) await syncCalendars();
    } catch (e) {
      console.error("[kick]", (e as Error).message);
    }
  });
}
