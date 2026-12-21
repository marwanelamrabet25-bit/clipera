import Link from "next/link";
import { Search, Users } from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import { NewClientButton } from "@/components/admin/client-forms";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty";
import { Input } from "@/components/ui/field";
import { requireAdmin } from "@/lib/auth";
import { dateNumeric } from "@/lib/format";
import { formatPhone } from "@/lib/phone";

export const metadata = { title: "Clients" };

type Row = {
  id: string; first_name: string; last_name: string; email: string | null; phone: string | null; created_at: string;
  bookings: { starts_at: string; status: string }[];
};

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z]/g, "");

export default async function ClientsPage({ searchParams }: { searchParams: Promise<{ q?: string; supprime?: string }> }) {
  const { q: rawQ, supprime } = await searchParams;
  const { supabase } = await requireAdmin();
  const q = (rawQ ?? "").trim().replace(/[%,()]/g, " ").slice(0, 60);

  let query = supabase.from("clients").select("id, first_name, last_name, email, phone, created_at, bookings(starts_at, status)");
  if (q) {
    const digits = q.replace(/\D/g, "");
    const parts = q.split(/\s+/);
    const or = [`first_name.ilike.%${q}%`, `last_name.ilike.%${q}%`, `email.ilike.%${q}%`];
    if (digits.length >= 4) or.push(`phone.ilike.%${digits.slice(-8)}%`);
    if (parts.length >= 2) or.push(`and(first_name.ilike.%${parts[0]}%,last_name.ilike.%${parts.slice(1).join(" ")}%)`);
    query = query.or(or.join(","));
  }
  const [{ data }, all] = await Promise.all([
    query.order("last_name").order("first_name").limit(300),
    q ? Promise.resolve({ data: null }) : supabase.from("clients").select("id, first_name, last_name, email, phone").limit(5000),
  ]);
  const rows = (data ?? []) as Row[];
  // Composant serveur rendu à chaque requête (après lecture de la session) : l'heure courante est voulue.
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();

  // Doublons possibles : même téléphone, même e-mail, ou même nom complet. Jamais fusionnés sans ton accord.
  const dupes: { a: string; b: string; label: string; why: string }[] = [];
  if (all.data) {
    const seen = new Map<string, { id: string; label: string }>();
    for (const c of all.data as { id: string; first_name: string; last_name: string; email: string | null; phone: string | null }[]) {
      const label = `${c.first_name} ${c.last_name}`;
      const keys: [string, string][] = [[`n:${norm(c.first_name)}|${norm(c.last_name)}`, "même nom"]];
      if (c.phone) keys.push([`p:${c.phone}`, "même téléphone"]);
      if (c.email) keys.push([`e:${c.email.toLowerCase()}`, "même e-mail"]);
      for (const [k, why] of keys) {
        const prev = seen.get(k);
        if (prev && prev.id !== c.id && !dupes.some((d) => (d.a === prev.id && d.b === c.id) || (d.a === c.id && d.b === prev.id))) dupes.push({ a: prev.id, b: c.id, label: `${prev.label} / ${label}`, why });
        else if (!prev) seen.set(k, { id: c.id, label });
      }
    }
  }

  return (
    <>
      <PageHeader title="Clients" description={`${rows.length}${rows.length === 300 ? "+" : ""} fiche${rows.length > 1 ? "s" : ""}${q ? " trouvée" + (rows.length > 1 ? "s" : "") : ""}`} actions={<NewClientButton />} />
      {supprime && <p className="mb-4 rounded-sm border border-line bg-raised px-3 py-2.5 text-sm text-fg-2">Fiche supprimée. Les rendez-vous passés sont conservés sans données personnelles.</p>}

      <form action="/admin/clients" className="relative mb-5 sm:max-w-sm" role="search">
        <Search className="pointer-events-none absolute left-3 top-3.5 size-4 text-fg-3" aria-hidden="true" />
        <Input name="q" defaultValue={q} placeholder="Nom, téléphone ou e-mail" className="pl-9" aria-label="Rechercher un client" />
      </form>

      {dupes.length > 0 && (
        <Card className="mb-5">
          <CardHeader title="Doublons possibles" count={dupes.length} />
          <ul className="divide-y divide-line">
            {dupes.slice(0, 10).map((d) => (
              <li key={`${d.a}-${d.b}`}>
                <Link href={`/admin/clients/${d.a}?comparer=${d.b}`} className="flex items-center justify-between gap-3 px-4 py-3 text-sm hover:bg-raised">
                  <span className="truncate text-fg">{d.label}</span>
                  <span className="shrink-0 text-[13px] text-fg-3">{d.why} · Comparer</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card>
        {rows.length === 0 ? (
          <EmptyState icon={Users} title={q ? "Aucune fiche ne correspond" : "Aucun client pour le moment"} description={q ? undefined : "Une fiche est créée à chaque nouvelle demande ou rendez-vous ajouté."} />
        ) : (
          <ul className="divide-y divide-line">
            {rows.map((c) => {
              const done = c.bookings.filter((b) => b.status === "completed");
              const last = done.map((b) => b.starts_at).sort().at(-1);
              const next = c.bookings.filter((b) => ["pending", "accepted", "confirmed"].includes(b.status) && new Date(b.starts_at).getTime() > now).map((b) => b.starts_at).sort()[0];
              return (
                <li key={c.id}>
                  <Link href={`/admin/clients/${c.id}`} className="flex items-center gap-4 px-4 py-3 hover:bg-raised">
                    <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-overlay text-[13px] font-semibold text-fg-2" aria-hidden="true">
                      {(c.first_name[0] ?? "").toUpperCase()}{(c.last_name[0] ?? "").toUpperCase()}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-fg">{c.first_name} {c.last_name}</span>
                      <span className="block truncate text-[13px] text-fg-3">{[c.phone ? formatPhone(c.phone) : null, c.email].filter(Boolean).join(" · ") || "Aucune coordonnée"}</span>
                    </span>
                    <span className="hidden shrink-0 text-right text-[13px] sm:block">
                      <span className="block text-fg-2 tnum">{done.length} visite{done.length > 1 ? "s" : ""}</span>
                      <span className="block text-fg-3">{next ? `Prochain ${dateNumeric(next)}` : last ? `Dernière ${dateNumeric(last)}` : "—"}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </>
  );
}
