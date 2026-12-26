"use client";
import Link from "next/link";
import { CalendarDays, Footprints, MapPin, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { APPOINTMENT_COLOR, APPOINTMENT_TYPE, INTEREST, INTEREST_TONE, VISIT_STATUS, VISIT_TONE, label } from "@/lib/constants";
import { dayMonth, parisDate, time, weekday } from "@/lib/format";
import { propertyFull } from "@/lib/names";
import { loadAppointment } from "@/lib/actions/records";
import { Badge, EmptyState } from "../ui/misc";
import { Button } from "../ui/button";
import { useForms } from "../forms";
import { MemberName, useApp } from "../app-context";
import { List, useNow } from "./bits";

export type ApptRow = { id: string; type: string; title: string; starts_at: string; ends_at: string; status: string; location: string | null; assigned_to?: string | null; contacts?: { id: string; display_name: string | null } | null; properties?: { id: string; title: string | null; type: string; city: string } | null; visits?: { id: string; status?: string } | null };
export const useEditAppointment = () => { const { edit } = useForms(); return async (id: string) => { const a = await loadAppointment(id); if (a) edit("appointment", id, { ...a, duration: String(a.duration), reminder_minutes: a.reminder_minutes == null ? "" : String(a.reminder_minutes) }); }; };

export function DateBlock({ at, muted }: { at: string; muted?: boolean }) { return <span className={cn("num w-14 shrink-0 text-center", muted && "opacity-60")}><span className="block text-xs capitalize text-muted">{weekday(at)}</span><span className="block font-medium">{dayMonth(at)}</span></span>; }

export function ApptLine({ a, showDate = true }: { a: ApptRow; showDate?: boolean }) {
  const open = useEditAppointment(); const c = APPOINTMENT_COLOR[a.type]; const off = a.status === "annule"; const past = Date.parse(a.ends_at) < useNow();
  return (
    <button type="button" onClick={() => open(a.id)} className={cn("flex w-full items-center gap-3.5 px-4 py-3 text-left hover:bg-canvas", (off || past) && "opacity-70")}>{showDate && <DateBlock at={a.starts_at} />}<span className="w-1 self-stretch rounded-full" style={{ background: c.bar }} aria-hidden />
      <span className="min-w-0 flex-1"><span className={cn("block truncate font-medium", off && "line-through")}>{a.title}</span><span className="num block truncate text-sm text-muted">{time(a.starts_at)} à {time(a.ends_at)} · {label(APPOINTMENT_TYPE, a.type)}{a.location && ` · ${a.location}`}</span></span>{off && <Badge>Annulé</Badge>}</button>
  );
}
export function ApptPanel({ items, defaults }: { items: ApptRow[]; defaults: Record<string, unknown> }) {
  const { create } = useForms(); const add = <Button onClick={() => create("appointment", defaults, { stay: true })}><Plus />Planifier un rendez-vous</Button>;
  if (!items.length) return <List><EmptyState icon={CalendarDays} title="Aucun rendez-vous" action={add} /></List>;
  const now = parisDate(); const next = items.filter((a) => parisDate(a.starts_at) >= now).reverse(), past = items.filter((a) => parisDate(a.starts_at) < now);
  return <div className="space-y-5"><div className="flex justify-end">{add}</div>{!!next.length && <List>{next.map((a) => <ApptLine key={a.id} a={a} />)}</List>}{!!past.length && <div><p className="mb-2 text-sm font-medium text-muted">Passés</p><List>{past.map((a) => <ApptLine key={a.id} a={a} />)}</List></div>}</div>;
}

export type VisitLineRow = { id: string; status: string; scheduled_at: string; assigned_to: string | null; contacts?: { id: string; display_name: string | null } | null; properties?: { id: string; title: string | null; type: string; city: string; address?: string | null } | null; visit_reports?: { interest: string | null; next_action?: string | null; comments?: string | null } | null };
export function VisitState({ v }: { v: VisitLineRow }) {
  const { today } = useApp(); const now = useNow(); if (v.visit_reports) return v.visit_reports.interest ? <Badge tone={INTEREST_TONE[v.visit_reports.interest]}>Intérêt {label(INTEREST, v.visit_reports.interest).toLowerCase()}</Badge> : <Badge tone="ok">Compte rendu fait</Badge>;
  if (v.status !== "annulee" && parisDate(v.scheduled_at) <= today && Date.parse(v.scheduled_at) < now) return <Badge tone="warn">Compte rendu à faire</Badge>; return <Badge tone={VISIT_TONE[v.status]}>{label(VISIT_STATUS, v.status)}</Badge>;
}
export function VisitLine({ v, by = "both" }: { v: VisitLineRow; by?: "contact" | "property" | "both" }) {
  const name = by === "contact" ? (v.contacts?.display_name ?? "Visiteur non précisé") : by === "property" ? propertyFull(v.properties) : [v.contacts?.display_name, propertyFull(v.properties)].filter(Boolean).join(" · ");
  return <Link href={`/visites/${v.id}`} className="flex items-center gap-3.5 px-4 py-3 hover:bg-canvas"><DateBlock at={v.scheduled_at} muted={v.status === "annulee"} /><span className="min-w-0 flex-1"><span className="block truncate font-medium">{name}</span><span className="num flex items-center gap-1 truncate text-sm text-muted">{time(v.scheduled_at)}{v.properties?.address && by !== "contact" && <><span>·</span><MapPin className="size-3.5" />{v.properties.address}</>}{v.assigned_to && <> · <MemberName id={v.assigned_to} /></>}</span></span><VisitState v={v} /></Link>;
}
export function VisitPanel({ items, by, defaults }: { items: VisitLineRow[]; by: "contact" | "property"; defaults: Record<string, unknown> }) {
  const { create } = useForms(); const add = <Button onClick={() => create("appointment", { type: "visite", ...defaults }, { stay: true, title: "Nouvelle visite" })}><Plus />Planifier une visite</Button>;
  return items.length ? <div className="space-y-4"><div className="flex justify-end">{add}</div><List>{items.map((v) => <VisitLine key={v.id} v={v} by={by} />)}</List></div> : <List><EmptyState icon={Footprints} title="Aucune visite" action={add} /></List>;
}
