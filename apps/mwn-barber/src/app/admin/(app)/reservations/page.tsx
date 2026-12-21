import Link from "next/link";
import { Inbox, Search } from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import { BookingItem } from "@/components/admin/booking-item";
import { NewBookingButton } from "@/components/admin/new-booking-button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty";
import { Input } from "@/components/ui/field";
import { Segmented } from "@/components/ui/segmented";
import { buttonClass } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth";
import { dayLongYear } from "@/lib/format";
import { BOOKING_FILTERS } from "@/lib/status";
import { localYmd } from "@/lib/time";
import { BOOKING_WITH_CLIENT, type BookingStatus, type BookingWithClient } from "@/lib/types";

export const metadata = { title: "Réservations" };

const PERIODS = [
  { key: "a-venir", label: "À venir" },
  { key: "passees", label: "Passées" },
  { key: "toutes", label: "Toutes dates" },
];
const PAGE = 60;

/** Les réservations closes se consultent surtout dans le passé ; les actives, à venir. */
function defaultPeriod(key: string | undefined): string {
  const f = BOOKING_FILTERS.find((x) => x.key === key);
  return f?.statuses?.every((s) => ["refused", "cancelled", "expired", "completed"].includes(s)) ? "toutes" : "a-venir";
}

type Params = { statut?: string; q?: string; periode?: string; nb?: string };

export default async function ReservationsPage({ searchParams }: { searchParams: Promise<Params> }) {
  const sp = await searchParams;
  const { supabase } = await requireAdmin();
  const filter = BOOKING_FILTERS.find((f) => f.key === sp.statut) ?? BOOKING_FILTERS[0]!;
  const period = PERIODS.find((p) => p.key === sp.periode)?.key ?? defaultPeriod(filter.key);
  const q = (sp.q ?? "").trim().slice(0, 60);
  const limit = Math.min(Math.max(Number(sp.nb) || PAGE, PAGE), 600);
  const nowIso = new Date().toISOString();

  // Recherche : référence exacte, ou fiche client (nom, téléphone, e-mail).
  let clientIds: string[] | null = null;
  if (q) {
    const safe = q.replace(/[%,()]/g, " ");
    const digits = safe.replace(/\D/g, "");
    const parts = safe.split(/\s+/);
    const or = [`first_name.ilike.%${safe}%`, `last_name.ilike.%${safe}%`, `email.ilike.%${safe}%`];
    if (digits.length >= 4) or.push(`phone.ilike.%${digits.slice(-8)}%`);
    if (parts.length >= 2) or.push(`and(first_name.ilike.%${parts[0]}%,last_name.ilike.%${parts.slice(1).join(" ")}%)`);
    const { data } = await supabase.from("clients").select("id").or(or.join(",")).limit(200);
    clientIds = (data ?? []).map((c) => c.id as string);
  }

  let query = supabase.from("bookings").select(BOOKING_WITH_CLIENT);
  if (filter.statuses) query = query.in("status", filter.statuses);
  if (period === "a-venir") query = query.gte("ends_at", nowIso);
  if (period === "passees") query = query.lt("ends_at", nowIso);
  if (q) {
    const ref = q.toUpperCase().replace(/[^A-Z0-9-]/g, "");
    const ors = [ref.length >= 4 ? `reference.ilike.%${ref}%` : null, clientIds?.length ? `client_id.in.(${clientIds.join(",")})` : null].filter(Boolean);
    query = ors.length ? query.or(ors.join(",")) : query.eq("id", "00000000-0000-0000-0000-000000000000");
  }
  query = query.order("starts_at", { ascending: period === "a-venir" }).limit(limit + 1);

  const statuses: BookingStatus[] = ["pending", "accepted", "confirmed", "completed", "refused", "cancelled", "expired"];
  const [list, ...counts] = await Promise.all([
    query,
    ...statuses.map((s) => {
      let c = supabase.from("bookings").select("id", { count: "exact", head: true }).eq("status", s);
      if (s === "accepted" || s === "confirmed") c = c.gte("ends_at", nowIso);
      return c;
    }),
  ]);
  const countOf = Object.fromEntries(statuses.map((s, i) => [s, counts[i]?.count ?? 0])) as Record<BookingStatus, number>;
  const rows = ((list.data ?? []) as unknown as BookingWithClient[]);
  const hasMore = rows.length > limit;
  const visible = rows.slice(0, limit);

  const href = (over: Partial<Params>) => {
    const p = new URLSearchParams();
    const next = { statut: filter.key, periode: period, q, ...over };
    if (next.statut && next.statut !== "toutes") p.set("statut", next.statut);
    if (next.periode && next.periode !== defaultPeriod(next.statut)) p.set("periode", next.periode);
    if (next.q) p.set("q", next.q);
    if (over.nb) p.set("nb", over.nb);
    const s = p.toString();
    return `/admin/reservations${s ? `?${s}` : ""}`;
  };

  // Regroupement par jour pour une lecture rapide.
  const groups: { day: string; label: string; items: BookingWithClient[] }[] = [];
  for (const b of visible) {
    const day = localYmd(b.starts_at);
    const last = groups[groups.length - 1];
    if (last && last.day === day) last.items.push(b);
    else groups.push({ day, label: dayLongYear(b.starts_at), items: [b] });
  }

  return (
    <>
      <PageHeader title="Réservations" actions={<NewBookingButton className="hidden lg:inline-flex" />} />

      <div className="space-y-3">
        <Segmented
          items={BOOKING_FILTERS.map((f) => ({
            key: f.key,
            label: f.label,
            href: href({ statut: f.key, periode: undefined, nb: undefined }),
            count: f.statuses && f.statuses.length === 1 && ["pending", "accepted", "confirmed"].includes(f.statuses[0]!) ? countOf[f.statuses[0]!] : undefined,
          }))}
          active={filter.key}
        />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <form action="/admin/reservations" className="relative flex-1 sm:max-w-sm" role="search">
            {filter.key !== "toutes" && <input type="hidden" name="statut" value={filter.key} />}
            <Search className="pointer-events-none absolute left-3 top-3.5 size-4 text-fg-3" aria-hidden="true" />
            <Input name="q" defaultValue={q} placeholder="Nom, téléphone, e-mail ou référence" className="pl-9" aria-label="Rechercher" />
          </form>
          <Segmented size="sm" items={PERIODS.map((p) => ({ ...p, href: href({ periode: p.key, nb: undefined }) }))} active={period} />
        </div>
      </div>

      <Card className="mt-5">
        {visible.length === 0 ? (
          <EmptyState
            icon={Inbox}
            title={q ? "Aucune réservation ne correspond à la recherche" : "Aucune réservation dans cette catégorie"}
            description={q ? "Vérifie l'orthographe, ou cherche par numéro de téléphone." : undefined}
          />
        ) : (
          groups.map((g) => (
            <section key={g.day} aria-label={g.label}>
              <h2 className="sticky top-14 z-10 border-b border-line bg-surface px-4 py-2 text-[13px] font-medium text-fg-2 lg:top-0">{g.label}</h2>
              <ul className="divide-y divide-line">
                {g.items.map((b) => <li key={b.id}><BookingItem booking={b} showDay={false} /></li>)}
              </ul>
            </section>
          ))
        )}
      </Card>
      {hasMore && (
        <div className="mt-4 flex justify-center">
          <Link href={href({ nb: String(limit + PAGE) })} scroll={false} className={buttonClass("secondary", "md")}>Afficher plus</Link>
        </div>
      )}
    </>
  );
}
