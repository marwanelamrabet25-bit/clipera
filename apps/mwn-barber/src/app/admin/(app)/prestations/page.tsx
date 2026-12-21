import { PageHeader } from "@/components/admin/page-header";
import { NewServiceButton, PromotionButton, ServiceForm } from "@/components/admin/service-forms";
import { Card, CardHeader } from "@/components/ui/card";
import { Tag } from "@/components/ui/badge";
import { requireAdmin } from "@/lib/auth";
import { dayLongYear, euros } from "@/lib/format";
import { priceFor } from "@/lib/offer";
import type { Promotion, Service } from "@/lib/types";

export const metadata = { title: "Prestations et tarifs" };

function promoState(p: Promotion, now: Date): { label: string; tone: "live" | "soon" | "over" | "off" } {
  if (!p.active) return { label: "Désactivée", tone: "off" };
  if (p.starts_at && new Date(p.starts_at) > now) return { label: "À venir", tone: "soon" };
  if (p.ends_at && new Date(p.ends_at) <= now) return { label: "Terminée", tone: "over" };
  return { label: "En cours", tone: "live" };
}

export default async function PrestationsPage() {
  const { supabase } = await requireAdmin();
  const [s, p] = await Promise.all([
    supabase.from("services").select("id, name, description, duration_minutes, price_cents, active, sort_order").order("sort_order").order("name"),
    supabase.from("promotions").select("id, service_id, label, price_cents, starts_at, ends_at, active, applies_on").order("starts_at", { nullsFirst: true }),
  ]);
  const services = (s.data ?? []) as Service[];
  const promotions = (p.data ?? []) as Promotion[];
  const now = new Date();

  return (
    <>
      <PageHeader title="Prestations et tarifs" description="Les prix se modifient ici, sans toucher au code. Chaque rendez-vous garde le prix en vigueur au moment de sa réservation." actions={<NewServiceButton />} />
      <div className="space-y-6">
        {services.map((svc) => {
          const offer = priceFor(svc, promotions.filter((x) => x.active), now, now);
          const list = promotions.filter((x) => x.service_id === svc.id);
          return (
            <Card key={svc.id}>
              <CardHeader title={svc.name} action={svc.active ? <Tag className="border-blue-line text-fg">Proposée</Tag> : <Tag>Masquée</Tag>} />
              <div className="grid grid-cols-1 gap-6 p-4 lg:grid-cols-[minmax(0,1fr)_320px]">
                <ServiceForm key={JSON.stringify(svc)} service={svc} />
                <div className="rounded-md border border-line bg-raised/40 p-4">
                  <p className="eyebrow">Prix affiché aujourd&apos;hui</p>
                  <p className="mt-1 flex items-baseline gap-2">
                    <span className="figure text-4xl text-fg">{euros(offer.priceCents)}</span>
                    {offer.promotion && <span className="text-sm text-fg-3 line-through">{euros(offer.regularPriceCents)}</span>}
                  </p>
                  <p className="mt-1 text-[13px] text-fg-3">
                    {offer.promotion
                      ? `${offer.promotion.label}${offer.promotion.ends_at ? ` jusqu'au ${dayLongYear(new Date(new Date(offer.promotion.ends_at).getTime() - 1)).toLowerCase()}` : ""}, puis ${euros(svc.price_cents)}.`
                      : "Tarif normal."}
                  </p>
                </div>
              </div>
              <div className="border-t border-line px-4 py-4">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <h3 className="text-sm font-semibold text-fg">Offres</h3>
                  <PromotionButton serviceId={svc.id} />
                </div>
                {list.length === 0 ? (
                  <p className="text-[13px] text-fg-3">Aucune offre : le prix normal s&apos;applique.</p>
                ) : (
                  <ul className="divide-y divide-line rounded-sm border border-line">
                    {list.map((pr) => {
                      const st = promoState(pr, now);
                      return (
                        <li key={pr.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-3 py-3">
                          <span className="figure w-14 text-lg text-fg">{euros(pr.price_cents)}</span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm text-fg">{pr.label}</span>
                            <span className="block text-[13px] text-fg-3">
                              {pr.starts_at ? `Du ${dayLongYear(pr.starts_at).toLowerCase()} ` : "Dès maintenant "}
                              {pr.ends_at ? `au ${dayLongYear(new Date(new Date(pr.ends_at).getTime() - 1)).toLowerCase()} inclus` : "sans date de fin"}
                              {" · selon la date "}{pr.applies_on === "appointment" ? "du rendez-vous" : "de la demande"}
                            </span>
                          </span>
                          <Tag className={st.tone === "live" ? "border-blue-line text-fg" : st.tone === "soon" ? "text-fg-2" : "text-fg-3"}>{st.label}</Tag>
                          <PromotionButton serviceId={svc.id} promotion={pr} />
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </Card>
          );
        })}
      </div>
    </>
  );
}
