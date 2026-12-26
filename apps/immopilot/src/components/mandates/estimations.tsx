"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Calculator, Plus } from "lucide-react";
import Link from "next/link";
import type { Tone } from "@/lib/constants";
import { ESTIMATION_STATUS, label } from "@/lib/constants";
import { dateMid, eur, m2 } from "@/lib/format";
import { propertyFull } from "@/lib/names";
import { saveEstimation } from "@/lib/actions/records";
import { Badge, EmptyState, PageHeader } from "../ui/misc";
import { Button } from "../ui/button";
import { Field } from "../ui/field";
import { EntityPicker } from "../ui/entity-picker";
import { useApp } from "../app-context";
import { useForms } from "../forms";
import { List, useRun } from "../records/bits";
import { Pager } from "../table/data-table";
import { MandateTabs } from "./table";
export const EST_TONE: Record<string, Tone> = { preparation: "neutral", validee: "brand", remise: "ok" };
type Row = { id: string; status: string; price_low: number | null; price_high: number | null; price_advised: number | null; updated_at: string; properties: { id: string; title: string | null; type: string; city: string; address: string | null; surface: number | null } };
export function EstimationsView({ rows, total }: { rows: Row[]; total: number }) {
  const { caps } = useApp(); const add = caps.metier && <Button variant="primary" asChild><Link href="/estimations/nouvelle"><Plus />Nouvelle estimation</Link></Button>;
  return <><PageHeader title="Estimations" count={total}>{add}</PageHeader><MandateTabs /><List>{rows.length ? rows.map((r) => <Link key={r.id} href={`/estimations/${r.id}`} className="flex items-center gap-4 px-4 py-3 hover:bg-canvas"><span className="min-w-0 flex-1"><span className="block truncate font-medium">{propertyFull(r.properties)}</span><span className="num block truncate text-sm text-muted">{[r.properties.address, r.properties.surface && m2(r.properties.surface), dateMid(r.updated_at)].filter(Boolean).join(" · ")}</span></span><span className="num shrink-0 text-right">{r.price_advised ? <span className="block font-medium">{eur(r.price_advised)}</span> : <span className="text-sm text-muted">Prix à fixer</span>}{r.price_low && r.price_high && <span className="block text-sm text-muted max-md:hidden">{eur(r.price_low)} à {eur(r.price_high)}</span>}</span><Badge tone={EST_TONE[r.status]}>{label(ESTIMATION_STATUS, r.status)}</Badge></Link>) : <EmptyState icon={Calculator} title="Aucune estimation" action={add}>Réunissez vos références de vente, vos arguments et votre avis, puis remettez une synthèse au propriétaire.</EmptyState>}</List><Pager total={total} /></>;
}
export function NewEstimation({ bien }: { bien: string | null }) {
  const [id, setId] = useState(bien); const { run, busy } = useRun(); const router = useRouter(); const { create } = useForms();
  return <div className="mx-auto max-w-lg"><PageHeader title="Nouvelle estimation" back={{ href: "/estimations", label: "Estimations" }} description="Choisissez le bien. Ses caractéristiques seront reprises telles qu’elles figurent sur sa fiche." /><div className="space-y-5 rounded-lg border bg-surface p-5"><Field label="Bien à estimer"><EntityPicker kind="property" value={id} onChange={(x) => setId(x)} /></Field><div className="flex items-center justify-between gap-3"><Button variant="ghost" onClick={() => create("property", {}, { title: "Nouveau bien à estimer" })}><Plus />Créer la fiche du bien</Button><Button variant="primary" disabled={!id} loading={busy} onClick={() => run(() => saveEstimation(null, { property_id: id }), undefined, (r) => r.ok && router.push(`/estimations/${r.id}`))}>Commencer</Button></div></div></div>;
}
