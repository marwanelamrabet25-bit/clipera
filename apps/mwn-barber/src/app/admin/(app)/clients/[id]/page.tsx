import { notFound } from "next/navigation";
import { Mail, Phone } from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import { BookingItem } from "@/components/admin/booking-item";
import { ClientEditForm, DeleteClientButton, MergeButton } from "@/components/admin/client-forms";
import { NewBookingButton } from "@/components/admin/new-booking-button";
import { Card, CardHeader } from "@/components/ui/card";
import { Stat } from "@/components/ui/stat";
import { requireAdmin } from "@/lib/auth";
import { dateNumeric, euros } from "@/lib/format";
import { formatPhone } from "@/lib/phone";
import { BOOKING_WITH_CLIENT, type BookingWithClient } from "@/lib/types";

export const metadata = { title: "Fiche client" };

const COLS = "id, first_name, last_name, email, phone, notes, source, created_at";

export default async function ClientPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ comparer?: string }> }) {
  const { id } = await params;
  const { comparer } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { supabase } = await requireAdmin();
  const [cRes, bRes, oRes] = await Promise.all([
    supabase.from("clients").select(COLS).eq("id", id).maybeSingle(),
    supabase.from("bookings").select(BOOKING_WITH_CLIENT).eq("client_id", id).order("starts_at", { ascending: false }).limit(200),
    comparer && /^[0-9a-f-]{36}$/i.test(comparer) ? supabase.from("clients").select(COLS).eq("id", comparer).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  if (!cRes.data) notFound();
  const c = cRes.data as { id: string; first_name: string; last_name: string; email: string | null; phone: string | null; notes: string | null; source: string; created_at: string };
  const bookings = (bRes.data ?? []) as unknown as BookingWithClient[];
  // Composant serveur rendu à chaque requête (après lecture de la session) : l'heure courante est voulue.
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();
  const upcoming = bookings.filter((b) => ["pending", "accepted", "confirmed"].includes(b.status) && new Date(b.ends_at).getTime() > now).reverse();
  const past = bookings.filter((b) => !upcoming.includes(b));
  const completed = bookings.filter((b) => b.status === "completed");
  const spent = completed.reduce((s, b) => s + b.price_cents + b.travel_fee_cents, 0);
  const cancelled = bookings.filter((b) => b.status === "cancelled").length;
  const name = `${c.first_name} ${c.last_name}`;

  return (
    <>
      <PageHeader
        back={{ href: "/admin/clients", label: "Clients" }}
        eyebrow={`Fiche créée le ${dateNumeric(c.created_at)} · ${c.source === "manual" ? "ajoutée par toi" : "demande en ligne"}`}
        title={name}
        actions={<NewBookingButton label="Nouveau rendez-vous" prefill={{ clientId: c.id, firstName: c.first_name, lastName: c.last_name, phone: c.phone ?? undefined, email: c.email ?? undefined }} />}
      />

      <div className="mb-6 flex flex-wrap gap-2">
        {c.phone && <a href={`tel:${c.phone}`} className="inline-flex h-10 items-center gap-2 rounded-sm border border-line-strong px-3 text-sm text-fg hover:bg-raised"><Phone className="size-4 text-fg-3" aria-hidden="true" /> {formatPhone(c.phone)}</a>}
        {c.email && <a href={`mailto:${c.email}`} className="inline-flex h-10 min-w-0 items-center gap-2 rounded-sm border border-line-strong px-3 text-sm text-fg hover:bg-raised"><Mail className="size-4 shrink-0 text-fg-3" aria-hidden="true" /> <span className="truncate">{c.email}</span></a>}
      </div>

      <div className="mb-6 grid grid-cols-3 gap-3">
        <Stat label="Visites" value={completed.length} hint={completed[0] ? `Dernière ${dateNumeric(completed[0].starts_at)}` : "Aucune"} />
        <Stat label="Total payé" value={euros(spent)} hint="Rendez-vous terminés" />
        <Stat label="Annulations" value={cancelled} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Card>
            <CardHeader title="À venir" count={upcoming.length} />
            {upcoming.length === 0 ? <p className="px-4 py-5 text-[13px] text-fg-3">Aucun rendez-vous à venir.</p> : (
              <ul className="divide-y divide-line">{upcoming.map((b) => <li key={b.id}><BookingItem booking={b} /></li>)}</ul>
            )}
          </Card>
          <Card>
            <CardHeader title="Historique" count={past.length} />
            {past.length === 0 ? <p className="px-4 py-5 text-[13px] text-fg-3">Pas encore d&apos;historique.</p> : (
              <ul className="divide-y divide-line">{past.map((b) => <li key={b.id}><BookingItem booking={b} /></li>)}</ul>
            )}
          </Card>
        </div>
        <div className="space-y-6">
          <Card>
            <CardHeader title="Coordonnées" />
            <div className="p-4"><ClientEditForm key={JSON.stringify(c)} client={c} /></div>
          </Card>
          <div className="flex flex-wrap gap-2">
            <MergeButton keep={c} other={oRes.data as typeof c | null} />
            <DeleteClientButton clientId={c.id} name={name} />
          </div>
        </div>
      </div>
    </>
  );
}
