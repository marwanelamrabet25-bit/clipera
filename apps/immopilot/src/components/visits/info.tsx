"use client";
import Link from "next/link";
import { Clock, MapPin, Phone } from "lucide-react";
import { PROPERTY_TYPE, label } from "@/lib/constants";
import { eur, m2, phoneFr } from "@/lib/format";
import { propertyFull } from "@/lib/names";
import type { VisitFull } from "@/lib/visit";
import { Button } from "../ui/button";
import { DpeBadge, Facts, Panel } from "../ui/misc";
import { VisitLine } from "../records/appointments";
export const place = (v: VisitFull) => v.appointments?.location || [v.properties?.address, v.properties?.postal_code, v.properties?.city].filter(Boolean).join(" ");
export function VisitInfo({ v }: { v: VisitFull }) {
  const c = v.contacts, p = v.properties, k = c?.buyer_criteria; const to = place(v);
  return (
    <div className="space-y-5">
      <Panel title="Visiteur" bodyClassName="p-4">{c ? <><div className="flex items-center justify-between gap-3"><div className="min-w-0"><Link href={`/clients/${c.id}`} className="block truncate font-medium hover:text-brand-ink">{c.display_name}</Link><p className="num text-sm text-muted">{phoneFr(c.phone) || c.email}</p></div>{c.phone && <Button asChild><a href={`tel:${c.phone}`}><Phone />Appeler</a></Button>}</div>{c.contact_preference && <p className="mt-3 flex items-center gap-2 text-sm text-warn"><Clock className="size-3.5" />{c.contact_preference}</p>}
        {k && <div className="mt-4 border-t pt-4"><Facts items={[["Budget", k.budget_max && `Jusqu’à ${eur(k.budget_max)}`], ["Recherche", k.property_types.map((t) => label(PROPERTY_TYPE, t)).join(", ")], ["Secteurs", k.cities.join(", ")], ["Indispensable", k.must_have.join(", ")]]} /></div>}</> : <p className="text-sm text-muted">Visiteur non précisé. Modifiez le rendez-vous pour le rattacher.</p>}</Panel>
      {p && <Panel title="Bien" bodyClassName="p-4"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><Link href={`/biens/${p.id}`} className="font-medium hover:text-brand-ink">{propertyFull(p)}</Link><p className="text-sm text-muted">{to}</p></div>{to && <Button asChild><a href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(to)}`} target="_blank" rel="noreferrer"><MapPin />Itinéraire</a></Button>}</div><div className="mt-4 border-t pt-4"><Facts items={[["Prix", p.price != null && <span className="num font-medium">{eur(p.price)}</span>], ["Surface", p.surface && m2(p.surface)], ["Pièces", p.rooms && `${p.rooms}${p.bedrooms ? ` dont ${p.bedrooms} chambres` : ""}`], ["Terrain", p.land_surface && m2(p.land_surface)], ["Énergie", p.dpe && <DpeBadge value={p.dpe} />], ["Atouts", p.features.join(", ")]]} /></div>{p.private_notes && <p className="mt-4 whitespace-pre-line rounded-md bg-sunken px-3 py-2 text-sm">{p.private_notes}</p>}</Panel>}
      {!!v.others.length && <Panel title="Ses autres visites"><div className="divide-y">{v.others.map((o) => <VisitLine key={o.id} v={o} by="property" />)}</div></Panel>}
    </div>
  );
}
