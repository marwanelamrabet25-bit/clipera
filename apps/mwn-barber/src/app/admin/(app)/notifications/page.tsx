import { Bell, CalendarSync, CircleCheck, Inbox, MailWarning, UserPlus, X } from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import { MarkAllReadButton } from "@/components/admin/notification-buttons";
import { RetryEmailButton } from "@/components/admin/booking-actions";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty";
import { openNotification } from "@/app/admin/actions/notifications";
import { requireAdmin } from "@/lib/auth";
import { cn } from "@/lib/cn";
import { dateTimeShort, relative } from "@/lib/format";
import type { Notification } from "@/lib/types";
import { TEMPLATE_LABEL } from "@/lib/email/labels";

export const metadata = { title: "Notifications" };

const ICON: Record<string, typeof Bell> = {
  booking_requested: Inbox,
  booking_confirmed: CircleCheck,
  booking_cancelled: X,
  booking_accepted: CircleCheck,
  booking_expired: X,
  manual_booking: UserPlus,
  email_failed: MailWarning,
  sync_failed: CalendarSync,
};

export default async function NotificationsPage() {
  const { supabase } = await requireAdmin();
  const [n, failed] = await Promise.all([
    supabase.from("notifications").select("id, type, title, body, booking_id, read_at, created_at").order("created_at", { ascending: false }).limit(150),
    supabase.from("email_outbox").select("id, template, to_email, last_error, attempts, created_at, booking_id").eq("status", "failed").order("created_at", { ascending: false }).limit(50),
  ]);
  const list = (n.data ?? []) as Notification[];
  const unread = list.filter((x) => !x.read_at).length;
  const now = new Date();

  return (
    <>
      <PageHeader title="Notifications" description={unread ? `${unread} non lue${unread > 1 ? "s" : ""}` : "Tout est lu."} actions={unread ? <MarkAllReadButton /> : null} />

      {(failed.data?.length ?? 0) > 0 && (
        <Card className="mb-6 border-red-line">
          <CardHeader title="E-mails non envoyés" count={failed.data!.length} />
          <ul className="divide-y divide-line">
            {failed.data!.map((m) => (
              <li key={m.id as string} className="flex items-center gap-3 px-4 py-3">
                <MailWarning className="size-4 shrink-0 text-red" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm text-fg">{TEMPLATE_LABEL[m.template as string] ?? (m.template as string)} · {m.to_email === "@admin" ? "pour toi" : (m.to_email as string)}</p>
                  <p className="truncate text-[13px] text-fg-3" title={(m.last_error as string) ?? undefined}>{(m.attempts as number)} tentative{(m.attempts as number) > 1 ? "s" : ""} · {(m.last_error as string) ?? "erreur inconnue"}</p>
                </div>
                <RetryEmailButton outboxId={m.id as string} />
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card>
        {list.length === 0 ? (
          <EmptyState icon={Bell} title="Aucune notification" description="Nouvelles demandes, confirmations et annulations apparaîtront ici." />
        ) : (
          <ul className="divide-y divide-line">
            {list.map((x) => {
              const Icon = ICON[x.type] ?? Bell;
              const href = x.booking_id ? `/admin/reservations/${x.booking_id}` : x.type === "sync_failed" ? "/admin/connexions" : "/admin/notifications";
              return (
                <li key={x.id}>
                  <form action={openNotification.bind(null, x.id, href)}>
                    <button type="submit" className={cn("flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-raised", !x.read_at && "bg-raised/40")}>
                      <span className={cn("mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-full border", !x.read_at ? "border-line-strong text-fg" : "border-line text-fg-3")}>
                        <Icon className="size-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={cn("block text-sm", !x.read_at ? "font-medium text-fg" : "text-fg-2")}>{x.title}</span>
                        {x.body && <span className="block truncate text-[13px] text-fg-3">{x.body}</span>}
                      </span>
                      <span className="flex shrink-0 items-center gap-2 text-2xs text-fg-3" title={dateTimeShort(x.created_at)}>
                        {relative(x.created_at, now)}
                        {!x.read_at && <span className="size-2 rounded-full bg-red" aria-label="Non lue" />}
                      </span>
                    </button>
                  </form>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </>
  );
}
