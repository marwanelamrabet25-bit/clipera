"use client";

import { Check, ChevronLeft, ChevronRight, Handshake } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardHeader } from "@/components/ui/misc";
import { FOLLOW_UP_TYPES, labelOf } from "@/domain/crm/labels";
import type { FollowUpItem } from "@/domain/crm/types";
import { api } from "@/lib/api-client";
import { useAction } from "@/lib/use-action";
import { cn, formatTime } from "@/lib/utils";

export type CalendarMeeting = { id: string; at: string; summary: string; companyId: string; company: string };

const WEEKDAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const monthFmt = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric" });
const dayFmt = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" });
const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Calendrier mensuel des relances et rendez-vous journalisés. */
export function CalendarView({ year, month, followUps, meetings, todayKey }: { year: number; month: number; followUps: FollowUpItem[]; meetings: CalendarMeeting[]; todayKey: string }) {
  const [selected, setSelected] = useState<string>(todayKey.startsWith(`${year}-${String(month).padStart(2, "0")}`) ? todayKey : `${year}-${String(month).padStart(2, "0")}-01`);
  const { busy, run } = useAction();

  const days = useMemo(() => {
    const first = new Date(year, month - 1, 1);
    const offset = (first.getDay() + 6) % 7;
    const start = new Date(year, month - 1, 1 - offset);
    const last = new Date(year, month, 0);
    const cells = Math.ceil((offset + last.getDate()) / 7) * 7;
    return Array.from({ length: cells }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
  }, [year, month]);

  const byDay = useMemo(() => {
    const m = new Map<string, { f: FollowUpItem[]; m: CalendarMeeting[] }>();
    const get = (k: string) => m.get(k) ?? (m.set(k, { f: [], m: [] }), m.get(k)!);
    for (const f of followUps) get(key(new Date(f.dueAt))).f.push(f);
    for (const x of meetings) get(key(new Date(x.at))).m.push(x);
    return m;
  }, [followUps, meetings]);

  const prev = month === 1 ? `${year - 1}-12` : `${year}-${String(month - 1).padStart(2, "0")}`;
  const next = month === 12 ? `${year + 1}-01` : `${year}-${String(month + 1).padStart(2, "0")}`;
  const sel = byDay.get(selected) ?? { f: [], m: [] };
  const nowMs = useMemo(() => new Date(`${todayKey}T00:00:00`).getTime(), [todayKey]);

  return (
    <div className="mx-auto grid w-full grid-cols-1 max-w-[1400px] gap-4 p-4 sm:p-6 xl:grid-cols-[minmax(0,1fr)_340px]">
      <Card>
        <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
          <h2 className="text-sm font-semibold capitalize text-fg">{monthFmt.format(new Date(year, month - 1, 1))}</h2>
          <div className="flex items-center gap-1">
            <Button asChild size="icon-sm" variant="ghost" aria-label="Mois précédent">
              <Link href={`/calendar?mois=${prev}`}>
                <ChevronLeft />
              </Link>
            </Button>
            <Button asChild size="sm" variant="ghost">
              <Link href="/calendar">Aujourd&apos;hui</Link>
            </Button>
            <Button asChild size="icon-sm" variant="ghost" aria-label="Mois suivant">
              <Link href={`/calendar?mois=${next}`}>
                <ChevronRight />
              </Link>
            </Button>
          </div>
        </div>
        <div className="grid grid-cols-7 border-b border-line text-center text-[11px] font-medium text-subtle">
          {WEEKDAYS.map((d) => (
            <div key={d} className="py-2">
              {d}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {days.map((d) => {
            const k = key(d);
            const items = byDay.get(k);
            const inMonth = d.getMonth() === month - 1;
            const overdue = items?.f.some((f) => f.status === "open" && new Date(f.dueAt).getTime() < nowMs);
            const count = (items?.f.length ?? 0) + (items?.m.length ?? 0);
            return (
              <button
                key={k}
                type="button"
                onClick={() => setSelected(k)}
                aria-label={`${dayFmt.format(d)} : ${count} élément(s)`}
                aria-pressed={selected === k}
                className={cn(
                  "flex min-h-24 flex-col gap-1 border-r border-b border-line p-1.5 text-left transition-colors hover:bg-hover [&:nth-child(7n)]:border-r-0",
                  !inMonth && "bg-canvas/40",
                  selected === k && "bg-primary-wash",
                )}
              >
                <span className={cn("tabular flex size-6 items-center justify-center rounded-full text-xs", k === todayKey ? "bg-primary-strong font-semibold text-white" : inMonth ? "text-fg" : "text-subtle")}>{d.getDate()}</span>
                {items?.m.slice(0, 2).map((x) => (
                  <span key={x.id} className="truncate rounded bg-violet-500/12 px-1 text-[11px] text-violet-300">
                    {formatTime(x.at)} {x.company}
                  </span>
                ))}
                {items?.f.slice(0, 3 - Math.min(2, items.m.length)).map((f) => (
                  <span
                    key={f.id}
                    className={cn(
                      "truncate rounded px-1 text-[11px]",
                      f.status !== "open" ? "bg-overlay text-subtle line-through" : new Date(f.dueAt).getTime() < nowMs ? "bg-danger-wash text-danger-soft" : "bg-primary-wash text-primary-soft",
                    )}
                  >
                    {f.company}
                  </span>
                ))}
                {count > 3 && <span className="text-[11px] text-subtle">+{count - 3}</span>}
                {overdue && <span className="sr-only">Relance en retard</span>}
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap gap-3 px-4 py-2.5 text-[11px] text-subtle">
          <Legend className="bg-primary-wash" label="Relance prévue" />
          <Legend className="bg-danger-wash" label="Relance en retard" />
          <Legend className="bg-overlay" label="Faite ou annulée" />
          <Legend className="bg-violet-500/12" label="Rendez-vous journalisé" />
        </div>
      </Card>

      <Card className="self-start">
        <CardHeader title={<span className="capitalize">{dayFmt.format(new Date(`${selected}T12:00:00`))}</span>} description={`${sel.f.length} relance(s) · ${sel.m.length} rendez-vous`} />
        <ul className="divide-y divide-line">
          {sel.m.map((x) => (
            <li key={x.id} className="flex items-start gap-2 px-4 py-2.5">
              <Handshake className="mt-0.5 size-4 shrink-0 text-violet-300" />
              <div className="min-w-0">
                <Link href={`/prospects/${x.companyId}?onglet=commercial`} className="block truncate text-[13px] text-fg hover:underline">
                  {x.company}
                </Link>
                <p className="text-xs text-subtle">
                  {formatTime(x.at)} · {x.summary}
                </p>
              </div>
            </li>
          ))}
          {sel.f.map((f) => (
            <li key={f.id} className="flex items-start gap-2 px-4 py-2.5">
              <div className="min-w-0 flex-1">
                <Link href={`/prospects/${f.companyId}?onglet=commercial`} className="block truncate text-[13px] text-fg hover:underline">
                  {f.company}
                </Link>
                <p className={cn("text-xs", f.status === "open" ? "text-muted" : "text-subtle line-through")}>
                  {formatTime(f.dueAt)} · {f.title}
                </p>
                <Badge tone="outline" className="mt-1">
                  {labelOf(FOLLOW_UP_TYPES, f.type)}
                </Badge>
              </div>
              {f.status === "open" && (
                <Button size="sm" variant="ghost" disabled={busy !== null} onClick={() => run(f.id, () => api(`/api/follow-ups/${f.id}`, { method: "PATCH", body: { status: "done" } }), "Relance terminée")}>
                  <Check />
                  Fait
                </Button>
              )}
            </li>
          ))}
          {!sel.f.length && !sel.m.length && <li className="px-4 py-8 text-center text-xs text-subtle">Rien de prévu ce jour-là.</li>}
        </ul>
      </Card>
    </div>
  );
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={cn("size-2.5 rounded-sm", className)} />
      {label}
    </span>
  );
}
