import { CalendarX } from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import { BlockPeriodButton, BookingRulesForm, DeleteBlockButton, HolidaysButton, OpeningHoursEditor } from "@/components/admin/availability-forms";
import { Card, CardHeader, SettingsSection } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty";
import { Tag } from "@/components/ui/badge";
import { requireAdmin } from "@/lib/auth";
import { dateTimeShort, dayLongYear, hour } from "@/lib/format";
import { addDaysYmd, localYmd } from "@/lib/time";

export const metadata = { title: "Disponibilités" };

const KIND: Record<string, string> = { block: "Indisponible", closure: "Fermeture", vacation: "Congés" };

export default async function DisponibilitesPage() {
  const { supabase } = await requireAdmin();
  const now = new Date();
  const [hours, settings, blocks] = await Promise.all([
    supabase.from("opening_hours").select("weekday, start_time, end_time").order("weekday").order("start_time"),
    supabase.from("settings").select("slot_interval_minutes, buffer_minutes, min_notice_minutes, max_advance_days").eq("id", 1).single(),
    supabase.from("time_blocks").select("id, starts_at, ends_at, kind, label, all_day").gte("ends_at", now.toISOString()).order("starts_at").limit(200),
  ]);
  const ranges = (hours.data ?? []).map((h) => ({ weekday: h.weekday as number, start: String(h.start_time).slice(0, 5), end: String(h.end_time).slice(0, 5) }));
  const year = Number(localYmd(now).slice(0, 4));
  const nextYear = now.getMonth() >= 9 ? year + 1 : year;

  return (
    <>
      <PageHeader title="Disponibilités" description="Ce qui est proposé aux clients : seuls les créneaux libres dans ces horaires apparaissent." actions={<BlockPeriodButton defaultDate={localYmd(now)} />} />

      <SettingsSection title="Horaires d'ouverture" description="Par jour de la semaine. Un jour sans plage est fermé.">
        {ranges.length === 0 && <p className="mb-3 rounded-sm border border-red-line bg-red-wash px-3 py-2.5 text-sm text-fg">Aucun horaire défini : la page de réservation n&apos;affiche aucun créneau.</p>}
        <OpeningHoursEditor initial={ranges} />
      </SettingsSection>

      <SettingsSection title="Règles des créneaux" description="Intervalle entre deux départs possibles, temps de battement après chaque client, délai minimum et horizon de réservation.">
        {settings.data && <BookingRulesForm initial={settings.data as { slot_interval_minutes: number; buffer_minutes: number; min_notice_minutes: number; max_advance_days: number }} />}
      </SettingsSection>

      <SettingsSection title="Périodes bloquées" description="Indisponibilités ponctuelles, fermetures, congés et jours fériés. Les rendez-vous déjà pris ne sont jamais modifiés automatiquement.">
        <div className="mb-4 flex flex-wrap gap-2">
          <BlockPeriodButton defaultDate={addDaysYmd(localYmd(now), 1)} label="Ajouter une période" variant="secondary" />
          <HolidaysButton year={nextYear} />
        </div>
        <Card>
          <CardHeader title="À venir" count={blocks.data?.length ?? 0} />
          {!blocks.data?.length ? (
            <EmptyState icon={CalendarX} title="Aucune période bloquée" />
          ) : (
            <ul className="divide-y divide-line">
              {blocks.data.map((b) => {
                const end = new Date(new Date(b.ends_at as string).getTime() - 1);
                const sameDay = localYmd(b.starts_at as string) === localYmd(end);
                return (
                  <li key={b.id as string} className="flex items-center gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-fg">
                        {b.all_day
                          ? sameDay ? dayLongYear(b.starts_at as string) : `${dayLongYear(b.starts_at as string)} → ${dayLongYear(end)}`
                          : sameDay ? `${dayLongYear(b.starts_at as string)}, ${hour(b.starts_at as string)} – ${hour(b.ends_at as string)}` : `${dateTimeShort(b.starts_at as string)} → ${dateTimeShort(b.ends_at as string)}`}
                      </p>
                      {b.label && <p className="truncate text-[13px] text-fg-3">{b.label as string}</p>}
                    </div>
                    <Tag>{KIND[b.kind as string] ?? (b.kind as string)}</Tag>
                    <DeleteBlockButton id={b.id as string} />
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </SettingsSection>
    </>
  );
}
