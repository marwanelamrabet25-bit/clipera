import { CalendarDays } from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import {
  AddIcsButton, CaldavConfigForm, ConnectAppleButton, DisconnectButton, FeedPanel, SyncNowButton,
} from "@/components/admin/calendar-connections";
import { Card, SettingsSection } from "@/components/ui/card";
import { requireAdmin } from "@/lib/auth";
import { decryptSecret } from "@/lib/crypto";
import { env } from "@/lib/env";
import { dateTimeShort, relative } from "@/lib/format";
import { serviceClient } from "@/lib/supabase/service";
import type { CalendarInfo } from "@/lib/calendar/caldav";

export const metadata = { title: "Calendriers connectés" };

type Conn = {
  id: string; provider: "caldav" | "ics"; label: string | null; server_url: string | null; username: string | null;
  target_calendar_url: string | null; target_calendar_name: string | null; busy_calendar_urls: string[];
  push_enabled: boolean; busy_enabled: boolean; status: "pending" | "connected" | "error";
  last_sync_at: string | null; last_success_at: string | null; last_error: string | null; available_calendars: CalendarInfo[];
};

export default async function ConnexionsPage() {
  const { supabase } = await requireAdmin();
  const now = new Date().toISOString();
  const [conns, settings, linked] = await Promise.all([
    supabase
      .from("calendar_connections")
      .select("id, provider, label, server_url, username, target_calendar_url, target_calendar_name, busy_calendar_urls, push_enabled, busy_enabled, status, last_sync_at, last_success_at, last_error, available_calendars")
      .order("created_at"),
    supabase.from("settings").select("ics_feed_include_accepted").eq("id", 1).single(),
    supabase.from("calendar_event_links").select("connection_id"),
  ]);
  const list = (conns.data ?? []) as unknown as Conn[];
  const caldav = list.find((c) => c.provider === "caldav") ?? null;
  const ics = list.filter((c) => c.provider === "ics");

  const busyCounts = new Map<string, number>();
  await Promise.all(list.map(async (c) => {
    const { count } = await supabase.from("external_busy").select("id", { count: "exact", head: true }).eq("connection_id", c.id).gt("ends_at", now);
    busyCounts.set(c.id, count ?? 0);
  }));
  const pushedCount = (linked.data ?? []).filter((l) => l.connection_id === caldav?.id).length;

  // Le jeton du lien d'abonnement n'est pas lisible depuis le navigateur : lu ici, côté serveur, après vérification de l'accès.
  const { data: feed } = await serviceClient().from("settings").select("ics_feed_token_encrypted").eq("id", 1).single();
  let feedUrl: string | null = null;
  if (feed?.ics_feed_token_encrypted) {
    try {
      feedUrl = `${env.siteUrl()}/api/calendar/feed/${decryptSecret(feed.ics_feed_token_encrypted)}.ics`;
    } catch {
      feedUrl = null; // clé de chiffrement changée : il faut recréer le lien.
    }
  }

  return (
    <>
      <PageHeader
        title="Calendriers connectés"
        description="Tes rendez-vous dans ton agenda Apple, et tes occupations personnelles qui bloquent des créneaux, sans jamais être visibles des clients."
      />

      <SettingsSection
        title="Calendrier Apple (iCloud)"
        description="Synchronisation dans les deux sens par CalDAV : les rendez-vous confirmés sont ajoutés, tes événements bloquent les créneaux."
      >
        {caldav ? (
          <Card>
            <ConnectionHeader conn={caldav} detail={caldav.username} />
            <div className="grid grid-cols-2 gap-px border-b border-line bg-line text-[13px] sm:grid-cols-3">
              <Figure label="Rendez-vous recopiés" value={caldav.push_enabled ? String(pushedCount) : "Désactivé"} />
              <Figure label="Périodes occupées à venir" value={caldav.busy_enabled ? String(busyCounts.get(caldav.id) ?? 0) : "Désactivé"} />
              <Figure label="Calendrier cible" value={caldav.push_enabled ? caldav.target_calendar_name ?? "À choisir" : "—"} className="col-span-2 sm:col-span-1" />
            </div>
            <div className="p-4">
              <CaldavConfigForm
                id={caldav.id}
                calendars={caldav.available_calendars ?? []}
                initial={{
                  targetUrl: caldav.target_calendar_url,
                  busyUrls: caldav.busy_calendar_urls ?? [],
                  pushEnabled: caldav.push_enabled,
                  busyEnabled: caldav.busy_enabled,
                }}
              />
            </div>
          </Card>
        ) : (
          <Card className="flex flex-col items-start gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <CalendarDays className="mt-0.5 size-5 shrink-0 text-fg-3" aria-hidden="true" />
              <div>
                <p className="text-sm text-fg">Aucun calendrier Apple connecté.</p>
                <p className="mt-0.5 text-[13px] text-fg-3">Il te faudra un mot de passe spécifique à l&apos;app, créé en deux minutes sur account.apple.com.</p>
              </div>
            </div>
            <ConnectAppleButton />
          </Card>
        )}
      </SettingsSection>

      <SettingsSection
        title="Autres calendriers (lecture seule)"
        description="Un lien ICS (Google Agenda, Outlook, calendrier public…) : ses événements bloquent les créneaux. Actualisé à chaque passage de la tâche planifiée."
      >
        <div className="space-y-3">
          {ics.map((c) => (
            <Card key={c.id}>
              <ConnectionHeader conn={c} detail={`${busyCounts.get(c.id) ?? 0} période${(busyCounts.get(c.id) ?? 0) > 1 ? "s" : ""} occupée${(busyCounts.get(c.id) ?? 0) > 1 ? "s" : ""} à venir`} />
            </Card>
          ))}
          {ics.length === 0 && <p className="text-sm text-fg-3">Aucun calendrier importé.</p>}
          <AddIcsButton />
        </div>
      </SettingsSection>

      <SettingsSection
        title="Lien d'abonnement (export)"
        description="Pour voir tes rendez-vous dans n'importe quel agenda, sans mot de passe : un lien privé en lecture seule. Moins immédiat que la connexion iCloud."
      >
        <FeedPanel url={feedUrl} includeAccepted={Boolean(settings.data?.ics_feed_include_accepted)} />
      </SettingsSection>

      <SettingsSection title="Confidentialité" description="Ce qui est lu et ce qui ne l'est jamais.">
        <ul className="space-y-2 text-[13px] leading-relaxed text-fg-2">
          <li>Des événements personnels, seules les heures de début et de fin sont enregistrées. Titres, lieux, notes et participants ne sont ni lus ni stockés.</li>
          <li>Les clients ne voient jamais pourquoi un créneau est indisponible.</li>
          <li>Le mot de passe d&apos;app et les liens sont chiffrés (AES-256-GCM) avant d&apos;être enregistrés, et ne sont jamais renvoyés au navigateur.</li>
        </ul>
      </SettingsSection>
    </>
  );
}

const STATUS: Record<Conn["status"], { label: string; dot: string }> = {
  pending: { label: "Identifiants vérifiés · pas encore synchronisé", dot: "bg-fg-3" },
  connected: { label: "Synchronisé", dot: "bg-blue" },
  error: { label: "Erreur de synchronisation", dot: "bg-red" },
};

function ConnectionHeader({ conn, detail }: { conn: Conn; detail?: string | null }) {
  const st = STATUS[conn.status];
  const name = conn.label || (conn.provider === "caldav" ? "Calendrier iCloud" : "Calendrier importé");
  return (
    <div className="border-b border-line p-4 last:border-b-0">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-fg">{name}</p>
          {detail && <p className="mt-0.5 truncate text-[13px] text-fg-3">{detail}</p>}
        </div>
        <div className="flex items-center gap-1">
          <SyncNowButton id={conn.id} />
          <DisconnectButton id={conn.id} name={name} canRemoveEvents={conn.provider === "caldav"} />
        </div>
      </div>
      <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px]">
        <span className={`size-1.5 rounded-full ${st.dot}`} aria-hidden="true" />
        <span className={conn.status === "error" ? "text-red" : "text-fg-2"}>{st.label}</span>
        {conn.status === "connected" && conn.last_success_at && (
          <span className="text-fg-3" title={dateTimeShort(conn.last_success_at)}>· {relative(conn.last_success_at)}</span>
        )}
        {conn.status === "error" && conn.last_sync_at && <span className="text-fg-3">· {dateTimeShort(conn.last_sync_at)}</span>}
      </p>
      {conn.status === "error" && conn.last_error && (
        <p className="mt-1.5 text-[13px] text-fg-3">
          {conn.last_error}
          {conn.last_success_at && <> Dernière réussite : {dateTimeShort(conn.last_success_at)}.</>}
        </p>
      )}
    </div>
  );
}

function Figure({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className={`min-w-0 bg-surface px-4 py-3 ${className ?? ""}`}>
      <p className="text-fg-3">{label}</p>
      <p className="mt-0.5 truncate text-sm text-fg">{value}</p>
    </div>
  );
}
