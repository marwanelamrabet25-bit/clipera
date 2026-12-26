import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/session";
import { signPhotos } from "@/lib/photos";
import { propertyFull } from "@/lib/names";
import { PROPERTY_TYPE, label } from "@/lib/constants";
import { eur, m2, phoneFr } from "@/lib/format";
import { legal } from "@/lib/listing";
import { DpeBadge, Facts } from "@/components/ui/misc";
import { PrintButton } from "@/components/print-button";
export const metadata: Metadata = { title: "Fiche commerciale" };
/** Fiche remise au client : ni adresse exacte, ni propriétaire, ni notes internes. */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; if (!/^[0-9a-f-]{36}$/i.test(id)) notFound(); const s = await getSession();
  const [{ data: p }, { data: m }, { data: o }] = await Promise.all([s.db.from("properties").select("reference, title, type, city, postal_code, price, surface, land_surface, rooms, bedrooms, bathrooms, floor, year_built, heating, dpe, ges, features, description, property_photos(storage_path, position)").eq("id", id).eq("organization_id", s.org).order("position", { referencedTable: "property_photos" }).maybeSingle(), s.db.from("mandates").select("fee_payer, fee_percent, fee_amount").eq("property_id", id).eq("status", "actif").limit(1).maybeSingle(), s.db.from("organizations").select("*").eq("id", s.org).single()]); if (!p) notFound();
  const ph = p.property_photos.slice(0, 5); const url = await signPhotos(s, ph.map((x) => x.storage_path));
  return (
    <main className="mx-auto max-w-[820px] bg-surface p-10 max-md:p-4 print:max-w-none print:p-0"><PrintButton back={`/biens/${id}`} />
      <header className="mb-6 flex items-start justify-between gap-6 border-b pb-4"><div><p className="text-lg font-semibold text-navy">{o?.name}</p><p className="text-sm text-muted">{[o?.address, o?.postal_code, o?.city].filter(Boolean).join(" ")}</p></div><p className="num text-sm text-muted">Réf. {p.reference}</p></header>
      {/* eslint-disable @next/next/no-img-element */}
      {!!ph.length && <div className="mb-6 grid grid-cols-4 gap-1.5"><img src={url[ph[0].storage_path]} alt="" className="col-span-4 aspect-[16/9] w-full rounded-md object-cover" />{ph.slice(1).map((x) => <img key={x.storage_path} src={url[x.storage_path]} alt="" className="aspect-[4/3] w-full rounded object-cover" />)}</div>}
      <div className="mb-5 flex items-start justify-between gap-6"><div><h1 className="text-2xl font-semibold text-navy">{propertyFull(p)}</h1><p className="text-ink-2">{label(PROPERTY_TYPE, p.type)}, {p.city}{p.postal_code && ` (${p.postal_code})`}</p></div>{p.price != null && <p className="num shrink-0 text-2xl font-semibold text-navy">{eur(p.price)}</p>}</div>
      <Facts cols={3} items={[["Surface", p.surface && m2(p.surface)], ["Terrain", p.land_surface && m2(p.land_surface)], ["Pièces", p.rooms], ["Chambres", p.bedrooms], ["Salles d’eau", p.bathrooms], ["Étage", p.floor], ["Construction", p.year_built], ["Chauffage", p.heating], ["Énergie", p.dpe && <span className="flex gap-3"><DpeBadge value={p.dpe} />{p.ges && <DpeBadge value={p.ges} kind="GES" />}</span>]]} />
      {p.description && <p className="mt-6 whitespace-pre-line leading-relaxed">{p.description}</p>}{!!p.features.length && <p className="mt-4"><span className="font-medium">Atouts :</span> {p.features.join(", ")}.</p>}
      <footer className="mt-8 flex items-end justify-between gap-8 border-t pt-4 text-sm"><div className="text-muted">{legal(p, m).map((l) => <p key={l}>{l}</p>)}{o?.professional_card && <p>Carte professionnelle {o.professional_card}</p>}<p>Document non contractuel.</p></div><div className="shrink-0 text-right"><p className="font-medium text-ink">{s.profile.first_name} {s.profile.last_name}</p><p className="num">{phoneFr(s.profile.phone ?? o?.phone)}</p><p>{o?.email ?? s.profile.email}</p></div></footer>
    </main>
  );
}
