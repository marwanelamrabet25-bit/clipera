"use client";
import Link from "next/link";
import { useState } from "react";
import { Check, ChevronDown, CircleHelp, Footprints, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { eur } from "@/lib/format";
import { useForms } from "../forms";
import { Button } from "../ui/button";
export type Match = { contact_id: string; contact_name: string; property_id: string; property_title: string; city: string; price: number | null; score: number; reasons: { label: string; etat: "ok" | "a_verifier" | "non" }[] };
/** Correspondance expliquée : le score n'est jamais montré sans ses raisons. */
export function MatchLine({ m, by, seen }: { m: Match; by: "property" | "contact"; seen?: boolean }) {
  const [open, setOpen] = useState(false); const { create } = useForms(); const ok = m.reasons.filter((r) => r.etat === "ok"), ask = m.reasons.filter((r) => r.etat === "a_verifier"), no = m.reasons.filter((r) => r.etat === "non");
  return (
    <div className="px-4 py-3"><div className="flex items-center gap-3.5"><span className={cn("num grid size-10 shrink-0 place-items-center rounded-full text-sm font-semibold ring-2 ring-inset", m.score >= 85 ? "bg-ok-wash text-ok ring-ok-line" : m.score >= 65 ? "bg-brand-wash text-brand-ink ring-brand-line" : "bg-sunken text-ink-2 ring-line-2")} title="Compatibilité sur 100">{m.score}</span>
      <div className="min-w-0 flex-1"><Link href={by === "property" ? `/biens/${m.property_id}` : `/clients/${m.contact_id}`} className="block truncate font-medium hover:text-brand-ink">{by === "property" ? m.property_title : m.contact_name}</Link><button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex max-w-full items-center gap-1 text-left text-sm text-muted hover:text-ink"><span className="truncate">{by === "property" && m.price != null && `${eur(m.price)} · `}{ok.length} {ok.length > 1 ? "critères remplis" : "critère rempli"}{ask.length > 0 && `, ${ask.length} à vérifier`}{no.length > 0 && `, ${no.length} non rempli${no.length > 1 ? "s" : ""}`}</span><ChevronDown className={cn("size-3.5 shrink-0 transition-transform", open && "rotate-180")} /></button></div>
      {seen ? <span className="text-sm text-muted">Déjà visité</span> : <Button size="sm" onClick={() => create("appointment", { type: "visite", property_id: m.property_id, contact_id: m.contact_id }, { stay: true, title: "Nouvelle visite" })}><Footprints /><span className="max-sm:sr-only">Planifier une visite</span></Button>}</div>
      {open && <ul className="mt-2.5 grid gap-x-6 gap-y-1 pl-13.5 text-sm sm:grid-cols-2">{m.reasons.map((r) => <li key={r.label} className="flex items-center gap-1.5">{r.etat === "ok" ? <Check className="size-3.5 text-ok" /> : r.etat === "non" ? <X className="size-3.5 text-bad" /> : <CircleHelp className="size-3.5 text-warn" />}<span className="text-ink-2">{r.label}{r.etat === "a_verifier" && " : à vérifier"}{r.etat === "non" && " : non rempli"}</span></li>)}</ul>}</div>
  );
}
