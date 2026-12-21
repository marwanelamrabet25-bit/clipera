"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { ChevronLeft, ChevronRight, House, Lock, Plus } from "lucide-react";
import { useNewBooking } from "@/components/admin/new-booking";
import { BlockForm, BlockPeriodButton } from "@/components/admin/availability-forms";
import { Segmented } from "@/components/ui/segmented";
import { Dialog } from "@/components/ui/dialog";
import { buttonClass } from "@/components/ui/button";
import { StatusDot } from "@/components/ui/badge";
import { cn } from "@/lib/cn";
import { STATUS_SHORT } from "@/lib/status";
import { addDaysYmd, isoWeekday, localMinutes, localToInstant, localYmd, minutesToHm } from "@/lib/time";
import { BlockSheet, BookingSheet, MoveDialog, type MoveRequest } from "./sheets";
import type { CalBlock, CalBooking, CalBusy, CalView, WeekHours } from "./types";

const PX_PER_HOUR = 64;
const PX_PER_MIN = PX_PER_HOUR / 60;
/** Statuts qu'on peut déplacer à la souris (un rendez-vous terminé ne bouge plus). */
const DRAGGABLE = new Set(["pending", "accepted", "confirmed"]);
const DAY_LETTERS = ["L", "M", "M", "J", "V", "S", "D"];
const DAY_SHORT = ["lun.", "mar.", "mer.", "jeu.", "ven.", "sam.", "dim."];
const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const MONTHS_SHORT = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const BLOCK_KIND: Record<CalBlock["kind"], string> = { block: "Indisponible", closure: "Fermeture", vacation: "Congés" };

type Seg = { start: number; end: number };

/** Portion d'un intervalle qui tombe dans une journée locale, en minutes d'horloge (0–1440). */
function segment(startIso: string, endIso: string, ymd: string): Seg | null {
  const ds = localToInstant(ymd, "00:00").getTime();
  const de = localToInstant(addDaysYmd(ymd, 1), "00:00").getTime();
  const s = new Date(startIso).getTime();
  const e = new Date(endIso).getTime();
  if (e <= ds || s >= de) return null;
  const start = s <= ds ? 0 : localMinutes(startIso);
  const end = e >= de ? 1440 : localMinutes(endIso);
  return { start, end: Math.max(end, start + 5) };
}

/** Répartit les rendez-vous qui se chevauchent (cas forcé) en colonnes côte à côte. */
function lanes(items: { b: CalBooking; seg: Seg }[]) {
  const sorted = [...items].sort((x, y) => x.seg.start - y.seg.start || y.seg.end - x.seg.end);
  const out: { b: CalBooking; seg: Seg; lane: number; lanes: number }[] = [];
  let cluster: typeof out = [];
  let laneEnds: number[] = [];
  let clusterEnd = -1;
  const flush = () => {
    for (const c of cluster) c.lanes = laneEnds.length;
    out.push(...cluster);
    cluster = [];
    laneEnds = [];
  };
  for (const it of sorted) {
    if (it.seg.start >= clusterEnd && cluster.length) flush();
    let lane = laneEnds.findIndex((end) => end <= it.seg.start);
    if (lane === -1) { lane = laneEnds.length; laneEnds.push(it.seg.end); } else laneEnds[lane] = it.seg.end;
    cluster.push({ ...it, lane, lanes: 1 });
    clusterEnd = Math.max(clusterEnd, it.seg.end);
  }
  flush();
  return out;
}

const dayNum = (ymd: string) => Number(ymd.slice(8, 10));
const monthIdx = (ymd: string) => Number(ymd.slice(5, 7)) - 1;
function addMonthsYmd(ymd: string, n: number) {
  const d = new Date(Date.UTC(Number(ymd.slice(0, 4)), monthIdx(ymd) + n, 1));
  return d.toISOString().slice(0, 10);
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const hourLabel = (m: number) => `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, "0") : ""}`;
const timeRange = (b: CalBooking) => `${hourLabel(localMinutes(b.startsAt))}–${hourLabel(localMinutes(b.endsAt))}`;
const shortName = (name: string) => {
  const [first, ...rest] = name.split(" ");
  return rest.length ? `${first} ${rest.join(" ").charAt(0)}.` : name;
};

function title(view: CalView, anchor: string, days: string[]) {
  if (view === "jour") return `${cap(DAY_SHORT[isoWeekday(anchor) - 1]!.replace(".", ""))} ${dayNum(anchor)} ${MONTHS[monthIdx(anchor)]} ${anchor.slice(0, 4)}`;
  if (view === "mois") return `${cap(MONTHS[monthIdx(anchor)]!)} ${anchor.slice(0, 4)}`;
  const a = days[0]!;
  const b = days[6]!;
  return monthIdx(a) === monthIdx(b)
    ? `${dayNum(a)} – ${dayNum(b)} ${MONTHS[monthIdx(b)]} ${b.slice(0, 4)}`
    : `${dayNum(a)} ${MONTHS_SHORT[monthIdx(a)]} – ${dayNum(b)} ${MONTHS_SHORT[monthIdx(b)]} ${b.slice(0, 4)}`;
}

const STYLE: Record<string, string> = {
  pending: "border-red bg-red-wash",
  accepted: "border-blue border-dashed bg-blue-wash/60",
  confirmed: "border-blue bg-blue-wash",
  completed: "border-fg-3 bg-raised text-fg-2",
};

export function CalendarBoard(props: {
  view: CalView | null;
  anchor: string;
  today: string;
  from: string;
  to: string;
  bookings: CalBooking[];
  blocks: CalBlock[];
  busy: CalBusy[];
  hours: WeekHours;
  slotInterval: number;
  nowIso: string;
  loadError: boolean;
}) {
  const { anchor, today, from, bookings, blocks, busy, hours } = props;
  // Sans vue choisie : semaine sur ordinateur, jour sur téléphone.
  const [autoView, setAutoView] = useState<CalView>("semaine");
  useEffect(() => {
    if (!props.view && window.matchMedia("(max-width: 639px)").matches) setAutoView("jour");
  }, [props.view]);
  const view = props.view ?? autoView;

  const [now, setNow] = useState(() => new Date(props.nowIso));
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);

  const [sheet, setSheet] = useState<CalBooking | null>(null);
  const [blockSheet, setBlockSheet] = useState<CalBlock | null>(null);
  const [move, setMove] = useState<MoveRequest | null>(null);
  const [blockAt, setBlockAt] = useState<{ date: string; time: string } | null>(null);
  const { open: openNewBooking } = useNewBooking();

  const weekDays = useMemo(() => Array.from({ length: 7 }, (_, i) => addDaysYmd(from, i)), [from]);
  const days = view === "jour" ? [anchor] : view === "semaine" ? weekDays : [];

  const href = (v: CalView, d: string) => `/admin/calendrier?vue=${v}&d=${d}`;
  const step = (dir: -1 | 1) =>
    view === "jour" ? addDaysYmd(anchor, dir) : view === "semaine" ? addDaysYmd(anchor, 7 * dir) : addMonthsYmd(anchor, dir);

  const bookingDays = useMemo(() => {
    const set = new Set<string>();
    for (const b of bookings) set.add(localYmd(b.startsAt));
    return set;
  }, [bookings]);

  return (
    <div>
      {/* Barre d'outils */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <h1 className="display min-w-0 truncate text-[22px] leading-tight text-fg lg:text-[26px]">{title(view, anchor, weekDays)}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center">
            <Link href={href(view, step(-1))} scroll={false} className={buttonClass("ghost", "sm", "w-9 px-0")} aria-label="Précédent">
              <ChevronLeft className="size-4" aria-hidden="true" />
            </Link>
            <Link href={href(view, today)} scroll={false} className={buttonClass("secondary", "sm")}>Aujourd&apos;hui</Link>
            <Link href={href(view, step(1))} scroll={false} className={buttonClass("ghost", "sm", "w-9 px-0")} aria-label="Suivant">
              <ChevronRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
          <Segmented
            size="sm"
            active={view}
            items={[
              { key: "jour", label: "Jour", href: href("jour", view === "mois" ? (anchor.slice(0, 7) === today.slice(0, 7) ? today : anchor) : anchor) },
              { key: "semaine", label: "Semaine", href: href("semaine", anchor) },
              ...(view === "mois" ? [{ key: "mois", label: "Mois", href: href("mois", anchor) }] : []),
            ]}
            className="sm:hidden"
          />
          <Segmented
            size="sm"
            active={view}
            items={[
              { key: "jour", label: "Jour", href: href("jour", anchor) },
              { key: "semaine", label: "Semaine", href: href("semaine", anchor) },
              { key: "mois", label: "Mois", href: href("mois", anchor) },
            ]}
            className="hidden sm:flex"
          />
          <div className="hidden sm:block">
            <BlockPeriodButton defaultDate={view === "jour" ? anchor : today} label="Bloquer" variant="secondary" />
          </div>
        </div>
      </div>

      {props.loadError && (
        <p role="alert" className="mb-4 rounded-sm border border-red-line bg-red-wash px-3 py-2.5 text-sm text-fg">
          Une partie du planning n&apos;a pas pu être chargée. Recharge la page avant de déplacer un rendez-vous.
        </p>
      )}

      {/* Bandeau des jours (vue jour) */}
      {view === "jour" && (
        <nav aria-label="Jours de la semaine" className="mb-3 grid grid-cols-7 gap-1">
          {weekDays.map((d, i) => {
            const active = d === anchor;
            return (
              <Link
                key={d}
                href={href("jour", d)}
                scroll={false}
                aria-current={active ? "date" : undefined}
                className={cn(
                  "flex flex-col items-center gap-0.5 rounded-sm py-1.5 text-[12px] transition-colors",
                  active ? "bg-fg text-on-light" : "text-fg-2 hover:bg-raised",
                )}
              >
                <span className={active ? "text-on-light/70" : "text-fg-3"}>{DAY_LETTERS[i]}</span>
                <span className={cn("tnum text-[15px] font-semibold", d === today && !active && "text-blue")}>{dayNum(d)}</span>
                <span className={cn("size-1 rounded-full", bookingDays.has(d) ? (active ? "bg-on-light" : "bg-fg-3") : "bg-transparent")} aria-hidden="true" />
              </Link>
            );
          })}
        </nav>
      )}

      {view === "mois" ? (
        <MonthGrid from={from} anchor={anchor} today={today} bookings={bookings} blocks={blocks} hours={hours} hrefDay={(d) => href("jour", d)} />
      ) : (
        <TimeGrid
          days={days}
          today={today}
          now={now}
          bookings={bookings}
          blocks={blocks}
          busy={busy}
          hours={hours}
          slotInterval={props.slotInterval}
          dayHref={(d) => href("jour", d)}
          onOpen={setSheet}
          onOpenBlock={setBlockSheet}
          onCreate={(date, time) => openNewBooking({ date, time })}
          onBlock={(date, time) => setBlockAt({ date, time })}
          onMove={setMove}
        />
      )}

      <Legend />

      <BookingSheet booking={sheet} onClose={() => setSheet(null)} onMove={(req) => { setSheet(null); setMove(req); }} />
      <BlockSheet block={blockSheet} onClose={() => setBlockSheet(null)} />
      <MoveDialog request={move} onClose={() => setMove(null)} />
      <Dialog open={blockAt !== null} onClose={() => setBlockAt(null)} title="Bloquer un créneau" description="Les clients ne pourront pas réserver sur cette période.">
        {blockAt && <BlockForm defaultDate={blockAt.date} defaultTime={blockAt.time} onDone={() => setBlockAt(null)} />}
      </Dialog>
    </div>
  );
}

// ── Grille horaire (jour, semaine) ───────────────────────────────────────
function TimeGrid({ days, today, now, bookings, blocks, busy, hours, slotInterval, dayHref, onOpen, onOpenBlock, onCreate, onBlock, onMove }: {
  days: string[];
  today: string;
  now: Date;
  bookings: CalBooking[];
  blocks: CalBlock[];
  busy: CalBusy[];
  hours: WeekHours;
  slotInterval: number;
  dayHref: (d: string) => string;
  onOpen: (b: CalBooking) => void;
  onOpenBlock: (b: CalBlock) => void;
  onCreate: (date: string, time: string) => void;
  onBlock: (date: string, time: string) => void;
  onMove: (m: MoveRequest) => void;
}) {
  const [canDrag, setCanDrag] = useState(false);
  useEffect(() => setCanDrag(window.matchMedia("(pointer: fine)").matches), []);
  const [ghost, setGhost] = useState<{ id: string; dayIdx: number; start: number; dur: number } | null>(null);
  const [hover, setHover] = useState<{ dayIdx: number; min: number } | null>(null);
  const colsRef = useRef<HTMLDivElement>(null);
  const suppressClick = useRef(false);
  const snap = Math.max(5, slotInterval);

  // Plage horaire affichée : horaires d'ouverture des jours visibles, élargie aux rendez-vous qui en sortent.
  const perDay = useMemo(() => days.map((ymd) => {
    const open = hours[isoWeekday(ymd)] ?? [];
    const items = bookings.flatMap((b) => {
      const seg = segment(b.startsAt, b.endsAt, ymd);
      return seg ? [{ b, seg, blockedSeg: segment(b.blockedFrom, b.blockedUntil, ymd) }] : [];
    });
    const blockSegs = blocks.flatMap((x) => {
      const seg = segment(x.startsAt, x.endsAt, ymd);
      return seg ? [{ x, seg }] : [];
    });
    const busySegs = busy.flatMap((x) => {
      const seg = segment(x.startsAt, x.endsAt, ymd);
      return seg ? [{ x, seg }] : [];
    });
    return { ymd, open, items, blockSegs, busySegs };
  }), [days, hours, bookings, blocks, busy]);

  // Base : horaires de toute la semaine (même un jour fermé garde la même grille), élargie aux rendez-vous visibles.
  let minM = Infinity;
  let maxM = -Infinity;
  for (const ranges of Object.values(hours)) {
    for (const o of ranges) { minM = Math.min(minM, o.start); maxM = Math.max(maxM, o.end); }
  }
  for (const d of perDay) {
    for (const it of d.items) { minM = Math.min(minM, it.seg.start); maxM = Math.max(maxM, it.seg.end); }
  }
  if (!Number.isFinite(minM)) { minM = 9 * 60; maxM = 19 * 60; }
  const gridStart = Math.max(0, Math.floor(minM / 60) * 60);
  const gridEnd = Math.min(1440, Math.max(gridStart + 6 * 60, Math.ceil(maxM / 60) * 60));
  const height = (gridEnd - gridStart) * PX_PER_MIN;
  const y = (m: number) => (Math.min(Math.max(m, gridStart), gridEnd) - gridStart) * PX_PER_MIN;
  const hourMarks = Array.from({ length: (gridEnd - gridStart) / 60 + 1 }, (_, i) => gridStart + i * 60);

  const minutesAt = (clientY: number, col: HTMLElement) => {
    const rect = col.getBoundingClientRect();
    return gridStart + (clientY - rect.top) / PX_PER_MIN;
  };

  const startDrag = (e: ReactPointerEvent, b: CalBooking, dayIdx: number) => {
    if (!canDrag || e.pointerType !== "mouse" || e.button !== 0 || !DRAGGABLE.has(b.status)) return;
    e.preventDefault();
    const origin = { dayIdx, start: localMinutes(b.startsAt), dur: b.durationMinutes, x: e.clientX, y: e.clientY };
    let moved = false;
    let current = { dayIdx, start: origin.start };
    const onMoveEvt = (ev: PointerEvent) => {
      if (!moved && Math.hypot(ev.clientX - origin.x, ev.clientY - origin.y) < 5) return;
      moved = true;
      document.body.style.cursor = "grabbing";
      const rect = colsRef.current!.getBoundingClientRect();
      const idx = Math.min(days.length - 1, Math.max(0, Math.floor((ev.clientX - rect.left) / (rect.width / days.length))));
      const raw = origin.start + (ev.clientY - origin.y) / PX_PER_MIN;
      const start = Math.min(gridEnd - origin.dur, Math.max(gridStart, Math.round(raw / snap) * snap));
      current = { dayIdx: idx, start };
      setGhost({ id: b.id, dayIdx: idx, start, dur: origin.dur });
    };
    const finish = (commit: boolean) => {
      window.removeEventListener("pointermove", onMoveEvt);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("keydown", onKey);
      document.body.style.cursor = "";
      setGhost(null);
      if (moved) {
        suppressClick.current = true;
        setTimeout(() => { suppressClick.current = false; }, 0);
      }
      if (commit && moved && (current.dayIdx !== origin.dayIdx || current.start !== origin.start)) {
        onMove({ booking: b, date: days[current.dayIdx]!, time: minutesToHm(current.start) });
      }
    };
    const onUp = () => finish(true);
    const onKey = (ev: KeyboardEvent) => { if (ev.key === "Escape") finish(false); };
    window.addEventListener("pointermove", onMoveEvt);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("keydown", onKey);
  };

  const nowMin = localMinutes(now);
  const todayIdx = days.indexOf(today);
  const multi = days.length > 1;

  return (
    <div className="overflow-hidden rounded-md border border-line bg-surface">
      {/* En-têtes de jours */}
      {multi && (
        <div className="flex border-b border-line">
          <div className="w-11 shrink-0 sm:w-14" aria-hidden="true" />
          <div className="grid flex-1" style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}>
            {perDay.map((d, i) => {
              const closed = d.open.length === 0;
              return (
                <Link
                  key={d.ymd}
                  href={dayHref(d.ymd)}
                  className={cn("flex min-w-0 flex-col items-center gap-0.5 border-l border-line py-2 text-center hover:bg-raised", i === 0 && "border-l-0")}
                >
                  <span className="text-[11px] text-fg-3 sm:text-[12px]">
                    <span className="sm:hidden">{DAY_LETTERS[i]}</span>
                    <span className="hidden sm:inline">{DAY_SHORT[i]}</span>
                  </span>
                  <span className={cn(
                    "tnum inline-flex size-7 items-center justify-center rounded-full text-[14px] font-semibold",
                    d.ymd === today ? "bg-fg text-on-light" : closed ? "text-fg-3" : "text-fg",
                  )}>
                    {dayNum(d.ymd)}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      )}
      {!multi && perDay[0]!.open.length === 0 && (
        <p className="border-b border-line px-4 py-2.5 text-[13px] text-fg-3">Jour de fermeture habituel : aucun créneau n&apos;est proposé aux clients.</p>
      )}

      <div className="flex">
        {/* Heures */}
        <div className="relative w-11 shrink-0 sm:w-14" style={{ height }} aria-hidden="true">
          {hourMarks.slice(0, -1).map((m) => (
            <span key={m} className="tnum absolute right-2 -translate-y-1/2 text-[11px] text-fg-3" style={{ top: y(m) }}>
              {m === gridStart ? "" : hourLabel(m)}
            </span>
          ))}
        </div>

        <div ref={colsRef} className="grid flex-1" style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}>
          {perDay.map((d, dayIdx) => {
            const closedRanges: Seg[] = [];
            let cursor = gridStart;
            for (const o of [...d.open].sort((a, b) => a.start - b.start)) {
              if (o.start > cursor) closedRanges.push({ start: cursor, end: o.start });
              cursor = Math.max(cursor, o.end);
            }
            if (cursor < gridEnd) closedRanges.push({ start: cursor, end: gridEnd });
            const laid = lanes(d.items.map(({ b, seg }) => ({ b, seg })));
            return (
              <div
                key={d.ymd}
                role="presentation"
                className={cn("relative cursor-cell border-l border-line", dayIdx === 0 && "border-l-0")}
                style={{ height }}
                onClick={(e) => {
                  if (suppressClick.current) return;
                  const m = minutesAt(e.clientY, e.currentTarget);
                  onCreate(d.ymd, minutesToHm(Math.floor(m / snap) * snap));
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  const m = minutesAt(e.clientY, e.currentTarget);
                  onBlock(d.ymd, minutesToHm(Math.floor(m / snap) * snap));
                }}
                onMouseMove={(e) => {
                  if (!canDrag || ghost) return;
                  const min = Math.floor(minutesAt(e.clientY, e.currentTarget) / snap) * snap;
                  if (!hover || hover.dayIdx !== dayIdx || hover.min !== min) setHover({ dayIdx, min });
                }}
                onMouseLeave={() => setHover(null)}
              >
                {/* Lignes d'heures et demi-heures */}
                {hourMarks.slice(1, -1).map((m) => (
                  <div key={m} className="pointer-events-none absolute inset-x-0 border-t border-line" style={{ top: y(m) }} aria-hidden="true" />
                ))}
                {hourMarks.slice(0, -1).map((m) => (
                  <div key={`h${m}`} className="pointer-events-none absolute inset-x-0 border-t border-dotted border-line/60" style={{ top: y(m + 30) }} aria-hidden="true" />
                ))}
                {/* Hors des horaires d'ouverture */}
                {closedRanges.map((c) => (
                  <div key={c.start} className="pointer-events-none absolute inset-x-0 bg-canvas/70" style={{ top: y(c.start), height: y(c.end) - y(c.start) }} aria-hidden="true" />
                ))}
                {/* Périodes bloquées */}
                {d.blockSegs.map(({ x, seg }) => (
                  <button
                    key={x.id}
                    type="button"
                    onClick={(e) => { e.stopPropagation(); onOpenBlock(x); }}
                    onMouseMove={(e) => e.stopPropagation()}
                    className="hatch absolute inset-x-0 flex items-start gap-1 overflow-hidden border-l-2 border-fg-3 bg-canvas/50 px-1.5 py-1 text-left text-[11px] text-fg-3 hover:text-fg-2"
                    style={{ top: y(seg.start), height: Math.max(14, y(seg.end) - y(seg.start)) }}
                    aria-label={`${BLOCK_KIND[x.kind]}${x.label ? ` : ${x.label}` : ""}`}
                  >
                    <Lock className="mt-px size-3 shrink-0" aria-hidden="true" />
                    <span className="truncate">{BLOCK_KIND[x.kind]}{x.label ? ` · ${x.label}` : ""}</span>
                  </button>
                ))}
                {/* Occupé dans l'agenda connecté : aucun détail n'est connu ni affiché */}
                {d.busySegs.map(({ x, seg }) => (
                  <div
                    key={x.id}
                    className="hatch pointer-events-none absolute inset-x-0 overflow-hidden border-l-2 border-line-strong px-1.5 py-1 text-[11px] text-fg-3"
                    style={{ top: y(seg.start), height: Math.max(14, y(seg.end) - y(seg.start)) }}
                    title="Occupé dans ton agenda (détails non importés)"
                  >
                    <span className="truncate">Occupé</span>
                  </div>
                ))}
                {/* Trajet bloqué autour des rendez-vous à domicile */}
                {d.items.filter((it) => it.b.location === "home" && it.blockedSeg).map(({ b, seg, blockedSeg }) => (
                  <div key={`t${b.id}`} className="pointer-events-none absolute inset-x-1" aria-hidden="true">
                    {blockedSeg!.start < seg.start && (
                      <div className="absolute inset-x-0 border-l border-dashed border-line-strong" style={{ top: y(blockedSeg!.start), height: y(seg.start) - y(blockedSeg!.start) }} />
                    )}
                    {blockedSeg!.end > seg.end && (
                      <div className="absolute inset-x-0 border-l border-dashed border-line-strong" style={{ top: y(seg.end), height: y(blockedSeg!.end) - y(seg.end) }} />
                    )}
                  </div>
                ))}
                {/* Survol : créneau proposé au clic */}
                {hover && hover.dayIdx === dayIdx && !ghost && hover.min >= gridStart && hover.min < gridEnd && (
                  <div
                    className="pointer-events-none absolute inset-x-1 flex items-center gap-1 rounded-[4px] border border-line-strong bg-raised/80 px-1.5 text-[11px] text-fg-2"
                    style={{ top: y(hover.min), height: Math.max(16, snap * PX_PER_MIN) }}
                    aria-hidden="true"
                  >
                    <Plus className="size-3" /> {hourLabel(hover.min)}
                  </div>
                )}
                {/* Rendez-vous */}
                {laid.map(({ b, seg, lane, lanes: n }) => {
                  const h = Math.max(18, y(seg.end) - y(seg.start));
                  const dragging = ghost?.id === b.id;
                  const compact = h < 40 || (multi && n > 1);
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onPointerDown={(e) => startDrag(e, b, dayIdx)}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!suppressClick.current) onOpen(b);
                      }}
                      onMouseMove={(e) => { e.stopPropagation(); if (hover) setHover(null); }}
                      aria-label={`${timeRange(b)}, ${b.name}, ${STATUS_SHORT[b.status]}`}
                      className={cn(
                        "absolute z-[1] overflow-hidden rounded-[4px] border-l-[3px] py-1 pl-1 pr-0.5 text-left text-fg transition-opacity sm:px-1.5",
                        "focus-visible:outline-2 focus-visible:outline-fg",
                        STYLE[b.status],
                        canDrag && DRAGGABLE.has(b.status) && "cursor-grab",
                        dragging && "opacity-40",
                      )}
                      style={{ top: y(seg.start), height: h, left: `calc(${(lane / n) * 100}% + 2px)`, width: `calc(${100 / n}% - 4px)` }}
                    >
                      {compact ? (
                        <span className="flex items-center gap-1 truncate text-[10px] leading-tight sm:text-[11px]">
                          <span className="tnum shrink-0 font-semibold">{hourLabel(seg.start)}</span>
                          {/* Colonnes étroites (semaine sur téléphone) : l'heure seule ; le nom est dans la fiche. */}
                          <span className={cn("truncate text-fg-2", multi && "hidden sm:inline")}>{multi ? shortName(b.name) : b.name}</span>
                        </span>
                      ) : (
                        <>
                          <span className="tnum block truncate text-[11px] font-semibold leading-tight">{timeRange(b)}</span>
                          <span className="mt-0.5 flex items-center gap-1 truncate text-[12px] leading-tight">
                            {b.location === "home" && <House className="size-3 shrink-0 text-fg-2" aria-label="À domicile" />}
                            <span className="truncate">{multi ? shortName(b.name) : b.name}</span>
                          </span>
                          {!multi && h >= 56 && (
                            <span className="mt-0.5 block truncate text-[11px] text-fg-3">
                              {STATUS_SHORT[b.status]} · {b.serviceName}{b.city && b.location === "home" ? ` · ${b.city}` : ""}
                            </span>
                          )}
                        </>
                      )}
                    </button>
                  );
                })}
                {/* Aperçu pendant le déplacement */}
                {ghost && ghost.dayIdx === dayIdx && (
                  <div
                    className="pointer-events-none absolute inset-x-1 z-[2] rounded-[4px] border border-fg bg-overlay/90 px-1.5 py-1 text-[11px] font-semibold text-fg"
                    style={{ top: y(ghost.start), height: Math.max(18, ghost.dur * PX_PER_MIN) }}
                    aria-hidden="true"
                  >
                    <span className="tnum">{hourLabel(ghost.start)}–{hourLabel(ghost.start + ghost.dur)}</span>
                  </div>
                )}
                {/* Heure actuelle */}
                {dayIdx === todayIdx && nowMin >= gridStart && nowMin <= gridEnd && (
                  <div className="pointer-events-none absolute inset-x-0 z-[3] flex items-center" style={{ top: y(nowMin) }} aria-hidden="true">
                    <span className="-ml-1 size-2 rounded-full bg-red-strong" />
                    <span className="h-px flex-1 bg-red-strong" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ── Vue mois ─────────────────────────────────────────────────────────────
function MonthGrid({ from, anchor, today, bookings, blocks, hours, hrefDay }: {
  from: string; anchor: string; today: string; bookings: CalBooking[]; blocks: CalBlock[]; hours: WeekHours; hrefDay: (d: string) => string;
}) {
  const cells = Array.from({ length: 42 }, (_, i) => addDaysYmd(from, i));
  const byDay = new Map<string, CalBooking[]>();
  for (const b of bookings) {
    const k = localYmd(b.startsAt);
    byDay.set(k, [...(byDay.get(k) ?? []), b]);
  }
  const month = anchor.slice(0, 7);
  return (
    <div className="overflow-hidden rounded-md border border-line bg-surface">
      <div className="grid grid-cols-7 border-b border-line">
        {DAY_SHORT.map((d, i) => (
          <div key={d} className="py-2 text-center text-[12px] text-fg-3">
            <span className="sm:hidden">{DAY_LETTERS[i]}</span>
            <span className="hidden sm:inline">{d}</span>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {cells.map((d, i) => {
          const list = byDay.get(d) ?? [];
          const inMonth = d.slice(0, 7) === month;
          const dayStart = localToInstant(d, "00:00").getTime();
          const dayEnd = localToInstant(addDaysYmd(d, 1), "00:00").getTime();
          const closedAllDay = blocks.find((x) => new Date(x.startsAt).getTime() <= dayStart && new Date(x.endsAt).getTime() >= dayEnd);
          const usuallyClosed = (hours[isoWeekday(d)] ?? []).length === 0;
          return (
            <Link
              key={d}
              href={hrefDay(d)}
              className={cn(
                "group relative flex min-h-[64px] min-w-0 flex-col gap-1 border-line p-1.5 transition-colors hover:bg-raised sm:min-h-[112px] sm:p-2",
                i % 7 !== 0 && "border-l",
                i >= 7 && "border-t",
                closedAllDay && "hatch",
                (usuallyClosed || !inMonth) && "bg-canvas/50",
              )}
              aria-label={`${dayNum(d)} ${MONTHS[monthIdx(d)]} : ${list.length} rendez-vous${closedAllDay ? `, ${BLOCK_KIND[closedAllDay.kind].toLowerCase()}` : ""}`}
            >
              <span className={cn(
                "tnum inline-flex size-6 items-center justify-center rounded-full text-[12px] font-semibold",
                d === today ? "bg-fg text-on-light" : inMonth ? "text-fg" : "text-fg-3",
              )}>
                {dayNum(d)}
              </span>
              {closedAllDay && <span className="hidden truncate text-[11px] text-fg-3 sm:block">{BLOCK_KIND[closedAllDay.kind]}{closedAllDay.label ? ` · ${closedAllDay.label}` : ""}</span>}
              {/* Mobile : points ; ordinateur : trois lignes au plus */}
              {list.length > 0 && (
                <span className="flex flex-wrap gap-0.5 sm:hidden" aria-hidden="true">
                  {list.slice(0, 4).map((b) => <StatusDot key={b.id} status={b.status} className="size-1.5" />)}
                </span>
              )}
              <span className="hidden flex-col gap-0.5 sm:flex">
                {list.slice(0, 3).map((b) => (
                  <span key={b.id} className="flex min-w-0 items-center gap-1.5 text-[11px] leading-tight text-fg-2">
                    <StatusDot status={b.status} className="size-1.5" />
                    <span className="tnum shrink-0 text-fg">{hourLabel(localMinutes(b.startsAt))}</span>
                    <span className="truncate">{shortName(b.name)}</span>
                  </span>
                ))}
                {list.length > 3 && <span className="text-[11px] text-fg-3">+ {list.length - 3} autre{list.length - 3 > 1 ? "s" : ""}</span>}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

function Legend() {
  const item = "inline-flex items-center gap-1.5";
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px] text-fg-3">
      <span className={item}><StatusDot status="pending" /> En attente</span>
      <span className={item}><StatusDot status="accepted" /> Attente client</span>
      <span className={item}><StatusDot status="confirmed" /> Confirmé</span>
      <span className={item}><StatusDot status="completed" /> Terminé</span>
      <span className={item}><span className="hatch size-3 rounded-[2px] border border-line-strong" aria-hidden="true" /> Bloqué ou occupé</span>
      <span className="hidden lg:inline">Clic sur une heure libre : nouveau rendez-vous · clic droit : bloquer · glisser un rendez-vous : le déplacer</span>
      <span className="lg:hidden">Touche une heure libre pour ajouter un rendez-vous</span>
    </div>
  );
}
