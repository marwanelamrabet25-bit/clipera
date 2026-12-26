"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarCheck, CalendarX2, ChevronLeft, ChevronRight, Footprints, MapPin, Pencil, Phone, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { APPOINTMENT_COLOR, APPOINTMENT_STATUS, APPOINTMENT_TYPE, label } from "@/lib/constants";
import { addDays, addMonths, dateLong, dayMonth, initials, mondayOf, monthYear, parisDate, parisTime, parisToUtc, relDay, time } from "@/lib/format";
import { propertyFull } from "@/lib/names";
import { deleteRecord, moveAppointment, setAppointmentStatus } from "@/lib/actions/records";
import { Button } from "../ui/button";
import { Badge, EmptyState } from "../ui/misc";
import { Select } from "../ui/field";
import { Sheet, useConfirm } from "../ui/overlay";
import { Segmented } from "../ui/tabs";
import { MemberName, useApp } from "../app-context";
import { useForms } from "../forms";
import { useQuery } from "../table/data-table";
import { useNow, useRun } from "../records/bits";
import { useEditAppointment } from "../records/appointments";

type Item = { id: string; type: string; title: string; starts_at: string; ends_at: string; status: string; location: string | null; notes: string | null; assigned_to: string | null; contact_id: string | null; property_id: string | null; contacts: { id: string; display_name: string | null; phone: string | null } | null; properties: { id: string; title: string | null; type: string; city: string; address: string | null; postal_code: string | null } | null; visits: { id: string; status: string; visit_reports: { id: string } | null } | null };
type Task = { id: string; title: string; due_date: string | null; priority: string };
type View = "jour" | "semaine" | "mois";
const H0 = 7, H1 = 21, PX = 54; // plage affichée et hauteur d'une heure
const mins = (t: string) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const dur = (a: Item) => Math.round((Date.parse(a.ends_at) - Date.parse(a.starts_at)) / 60_000);
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const DAYS = ["lun.", "mar.", "mer.", "jeu.", "ven.", "sam.", "dim."];

export function Agenda({ date, view, who, items: server, tasks }: { date: string; view: View; who: string | null; items: Item[]; tasks: Task[] }) {
  const { set, pending } = useQuery(); const { create } = useForms(); const app = useApp(); const router = useRouter(); const confirm = useConfirm(); const [open, setOpen] = useState<string | null>(null);
  const [moved, setMoved] = useState<Record<string, { starts_at: string; ends_at: string; from: string }>>({});
  const items = useMemo(() => server.map((a) => (moved[a.id] && moved[a.id].from === a.starts_at ? { ...a, ...moved[a.id] } : a)), [server, moved]);
  const live = items.filter((a) => a.status !== "annule"); const goto = (d: string, v?: View) => set({ date: d === app.today ? null : d, ...(v ? { vue: v === "semaine" ? null : v } : {}) });
  const step = (n: number, v: View = view) => goto(v === "mois" ? addMonths(date, n) : addDays(date, v === "semaine" ? 7 * n : n)); const mon = mondayOf(date);
  const title = view === "jour" ? cap(dateLong(date)) : view === "mois" ? cap(monthYear(date)) : `${mon.slice(0, 7) === addDays(mon, 6).slice(0, 7) ? dayMonth(mon).split(" ")[0] : dayMonth(mon)} au ${dayMonth(addDays(mon, 6))} ${addDays(mon, 6).slice(0, 4)}`;
  const add = (d = date, t = "") => create("appointment", { date: d, start: t, ...(who ? { assigned_to: who } : {}) });
  const move = async (a: Item, d: string, start: number, length: number, force = false) => {
    const s = parisToUtc(d, hhmm(start)); const orig = server.find((x) => x.id === a.id)!.starts_at; const undo = () => setMoved((m) => { const n = { ...m }; delete n[a.id]; return n; });
    setMoved((m) => ({ ...m, [a.id]: { starts_at: s.toISOString(), ends_at: new Date(s.getTime() + length * 60_000).toISOString(), from: orig } }));
    const r = await moveAppointment(a.id, d, hhmm(start), length, { force }).catch(() => ({ ok: false as const, error: "Connexion interrompue : le rendez-vous n’a pas bougé.", confirm: undefined }));
    if (r.ok) { toast.success(`Déplacé : ${relDay(d, app.today)} à ${hhmm(start).replace(":", " h ")}`); router.refresh(); return; }
    if (r.confirm && (await confirm({ title: "Créneau déjà occupé", body: r.error, confirm: "Déplacer quand même" }))) return move(a, d, start, length, true);
    undo(); if (!r.confirm) toast.error(r.error);
  };
  const sel = items.find((a) => a.id === open) ?? null;
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2">
        <h1 className="mr-1 text-2xl font-semibold text-navy max-md:w-full md:min-w-64"><span className="max-md:hidden">{title}</span><span className="md:hidden">Agenda</span></h1>
        <span className="flex items-center gap-1 max-md:hidden"><Button size="iconSm" aria-label="Période précédente" onClick={() => step(-1)}><ChevronLeft /></Button><Button size="sm" onClick={() => goto(app.today)}>Aujourd’hui</Button><Button size="iconSm" aria-label="Période suivante" onClick={() => step(1)}><ChevronRight /></Button></span>
        <span className="ml-auto flex items-center gap-2">{app.members.length > 1 && <Select aria-label="Agenda affiché" className="w-48 max-md:w-40" value={who ?? "tous"} onChange={(e) => set({ qui: e.target.value === app.uid ? null : e.target.value })} options={[{ value: app.uid, label: "Mon agenda" }, { value: "tous", label: "Toute l’équipe" }, ...app.members.filter((m) => m.id !== app.uid).map((m) => ({ value: m.id, label: m.name }))]} />}
          <span className="max-md:hidden"><Segmented label="Vue" value={view} onChange={(v) => set({ vue: v === "semaine" ? null : v })} options={[{ value: "jour", label: "Jour" }, { value: "semaine", label: "Semaine" }, { value: "mois", label: "Mois" }]} /></span><Button variant="primary" onClick={() => add()}><Plus /><span className="max-md:sr-only">Rendez-vous</span></Button></span>
      </div>
      <div className={cn("transition-opacity max-md:hidden", pending && "opacity-60")}>{view === "mois" ? <Month date={date} items={live} tasks={tasks} onDay={(d) => goto(d, "jour")} onOpen={setOpen} /> : <Grid key={view} days={view === "jour" ? [date] : Array.from({ length: 7 }, (_, i) => addDays(mon, i))} items={live} tasks={tasks} team={!who} onOpen={setOpen} onSlot={add} onMove={move} onDay={(d) => goto(d, "jour")} />}</div>
      <Mobile date={date} items={live} tasks={tasks} go={goto} step={(n) => step(n, "semaine")} onOpen={setOpen} add={() => add()} team={!who} pending={pending} />
      <Detail a={sel} onClose={() => setOpen(null)} />
    </>
  );
}

/** Place côte à côte les rendez-vous qui se chevauchent. */
function lanes(list: Item[]) {
  const out: { a: Item; s: number; e: number; lane: number; of: number }[] = []; let group: typeof out = []; let end = -1; const flush = () => { const n = Math.max(1, ...group.map((g) => g.lane + 1)); group.forEach((g) => (g.of = n)); out.push(...group); group = []; };
  for (const a of [...list].sort((x, y) => x.starts_at.localeCompare(y.starts_at))) { const s = mins(parisTime(a.starts_at)), e = s + Math.max(20, dur(a)); if (s >= end) { flush(); end = -1; } let lane = 0; while (group.some((g) => g.lane === lane && g.e > s)) lane++; group.push({ a, s, e, lane, of: 1 }); end = Math.max(end, e); }
  flush(); return out;
}
type Drag = { a: Item; day: number; start: number; len: number; mode: "move" | "size" };

function Grid({ days, items, tasks, team, onOpen, onSlot, onMove, onDay }: { days: string[]; items: Item[]; tasks: Task[]; team: boolean; onOpen: (id: string) => void; onSlot: (d: string, t: string) => void; onMove: (a: Item, d: string, start: number, len: number) => void; onDay: (d: string) => void }) {
  const { today } = useApp(); const { members } = useApp(); const box = useRef<HTMLDivElement>(null), cols = useRef<HTMLDivElement>(null); const [drag, setDrag] = useState<Drag | null>(null); const skip = useRef(false); const [now, setNow] = useState<number | null>(null);
  useEffect(() => { const t = () => setNow(mins(parisTime(new Date()))); t(); const i = setInterval(t, 60_000); return () => clearInterval(i); }, []);
  useEffect(() => { const first = Math.min(...items.filter((a) => days.includes(parisDate(a.starts_at))).map((a) => mins(parisTime(a.starts_at))), 9 * 60); box.current?.scrollTo({ top: Math.max(0, (first - H0 * 60 - 30) / 60) * PX }); }, [days.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const down = (e: React.PointerEvent, a: Item, day: number, mode: Drag["mode"]) => {
    if (e.button !== 0 || e.pointerType === "touch") return; e.stopPropagation(); const s0 = mins(parisTime(a.starts_at)), len = dur(a); const x0 = e.clientX, y0 = e.clientY; let cur: Drag | null = null; const r = cols.current!.getBoundingClientRect(); const w = r.width / days.length;
    const mv = (ev: PointerEvent) => { if (!cur && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 5) return; const d = Math.round(((ev.clientY - y0) / PX) * 4) * 15; cur = mode === "size" ? { a, day, start: s0, len: Math.max(15, len + d), mode } : { a, mode, len, day: Math.min(days.length - 1, Math.max(0, day + Math.round((ev.clientX - x0) / w))), start: Math.min(H1 * 60 - 15, Math.max(H0 * 60, s0 + d)) }; setDrag(cur); };
    const stop = () => { window.removeEventListener("pointermove", mv); window.removeEventListener("pointerup", up); window.removeEventListener("keydown", esc); setDrag(null); };
    const up = () => { stop(); if (cur) { skip.current = true; setTimeout(() => (skip.current = false), 50); if (cur.start !== s0 || cur.len !== len || cur.day !== day) onMove(a, days[cur.day], cur.start, cur.len); } };
    const esc = (ev: KeyboardEvent) => { if (ev.key === "Escape") { cur = null; stop(); } };
    window.addEventListener("pointermove", mv); window.addEventListener("pointerup", up); window.addEventListener("keydown", esc);
  };
  const hasAll = tasks.some((t) => days.includes(t.due_date ?? ""));
  return (
    <div className="overflow-hidden rounded-lg border bg-surface">
      <div className="flex border-b pr-[10px]"><div className="w-14 shrink-0" />{days.map((d, i) => <div key={d} className={cn("min-w-0 flex-1 px-2 py-2 text-center", i && "border-l")}><button type="button" onClick={() => onDay(d)} className="inline-flex items-baseline gap-1.5 text-sm text-muted hover:text-ink">{days.length > 1 ? DAYS[i] : cap(dateLong(d).split(" ")[0])}<span className={cn("num inline-grid h-7 min-w-7 place-items-center rounded-full text-base font-semibold", d === today ? "bg-brand text-white" : "text-ink")}>{Number(d.slice(8))}</span></button></div>)}</div>
      {hasAll && <div className="flex border-b bg-canvas/60 pr-[10px]"><div className="w-14 shrink-0 py-1.5 pr-2 text-right text-xs text-muted">Tâches</div>{days.map((d, i) => { const l = tasks.filter((t) => t.due_date === d); return <div key={d} className={cn("min-w-0 flex-1 space-y-0.5 p-1", i && "border-l")}>{l.slice(0, 2).map((t) => <Link key={t.id} href={`/taches?ouvrir=${t.id}`} title={t.title} className="block truncate rounded border bg-surface px-1.5 py-0.5 text-xs hover:border-brand-line hover:text-brand-ink">{t.title}</Link>)}{l.length > 2 && <Link href="/taches" className="block px-1.5 text-xs text-muted hover:text-brand-ink">et {l.length - 2} de plus</Link>}</div>; })}</div>}
      <div ref={box} className="scroll-soft relative h-[calc(100dvh-262px)] min-h-96 overflow-y-scroll"><div className="flex" style={{ height: (H1 - H0) * PX }}>
        <div className="relative w-14 shrink-0">{Array.from({ length: H1 - H0 }, (_, i) => i > 0 && <span key={i} className="num absolute right-2 -translate-y-1/2 text-xs text-muted" style={{ top: i * PX }}>{H0 + i} h</span>)}</div>
        <div ref={cols} className="relative flex flex-1">{Array.from({ length: H1 - H0 }, (_, i) => <span key={i} aria-hidden className="absolute inset-x-0 border-t" style={{ top: i * PX }} />)}
          {days.map((d, di) => <div key={d} className={cn("relative flex-1", di > 0 && "border-l", d === today && days.length > 1 && "bg-brand-wash/25")} onClick={(e) => { if (skip.current || e.target !== e.currentTarget) return; const y = e.clientY - e.currentTarget.getBoundingClientRect().top; onSlot(d, hhmm(H0 * 60 + Math.floor((y / PX) * 2) * 30)); }}>
            {d === today && now != null && now > H0 * 60 && now < H1 * 60 && <span aria-hidden className="pointer-events-none absolute inset-x-0 z-10 border-t-2 border-bad-solid before:absolute before:-left-1 before:-top-[5px] before:size-2 before:rounded-full before:bg-bad-solid" style={{ top: ((now - H0 * 60) / 60) * PX }} />}
            {lanes(items.filter((a) => parisDate(a.starts_at) === d)).map(({ a, s, e, lane, of }) => { const c = APPOINTMENT_COLOR[a.type]; const h = Math.max(20, ((Math.min(e, H1 * 60) - Math.max(s, H0 * 60)) / 60) * PX - 2); const off = drag?.a.id === a.id; return (
              <button key={a.id} type="button" onPointerDown={(ev) => down(ev, a, di, "move")} onClick={() => !skip.current && onOpen(a.id)} aria-label={`${time(a.starts_at)}, ${a.title}`} className={cn("group absolute overflow-hidden rounded-[6px] border-l-[3px] px-1.5 text-left text-xs leading-4 transition-shadow hover:z-10 hover:shadow-[0_4px_12px_-4px_rgb(16_24_40/0.25)]", h > 34 ? "py-1" : "flex items-center gap-1", off && "opacity-35", a.status === "termine" && "opacity-70")} style={{ top: (Math.max(0, s - H0 * 60) / 60) * PX + 1, height: h, left: `calc(${(lane / of) * 100}% + 2px)`, width: `calc(${100 / of}% - 5px)`, background: c.bg, borderColor: c.bar, color: c.text }}>
                <span className="num block shrink-0 whitespace-nowrap opacity-80">{time(a.starts_at)}{team && a.assigned_to && ` · ${initials(members.find((m) => m.id === a.assigned_to)?.name ?? "")}`}</span><span className={cn("block font-medium", h > 66 ? "line-clamp-2" : "truncate")}>{a.contacts?.display_name ?? a.title}</span>{h > 52 && <span className="block truncate opacity-80">{a.properties ? propertyFull(a.properties) : (a.location ?? label(APPOINTMENT_TYPE, a.type))}</span>}
                <span aria-hidden onPointerDown={(ev) => down(ev, a, di, "size")} className="absolute inset-x-0 bottom-0 h-2 cursor-ns-resize" /></button>); })}
            {drag && drag.day === di && <div className="pointer-events-none absolute inset-x-0.5 z-20 rounded-[6px] border-l-[3px] px-1.5 py-1 text-xs font-medium shadow-pop" style={{ top: ((drag.start - H0 * 60) / 60) * PX, height: Math.max(20, (drag.len / 60) * PX - 2), background: APPOINTMENT_COLOR[drag.a.type].bg, borderColor: APPOINTMENT_COLOR[drag.a.type].bar, color: APPOINTMENT_COLOR[drag.a.type].text }}><span className="num block">{hhmm(drag.start)} à {hhmm(Math.min(1439, drag.start + drag.len))}</span><span className="block truncate">{drag.a.contacts?.display_name ?? drag.a.title}</span></div>}
          </div>)}</div></div></div>
    </div>
  );
}

function Month({ date, items, tasks, onDay, onOpen }: { date: string; items: Item[]; tasks: Task[]; onDay: (d: string) => void; onOpen: (id: string) => void }) {
  const { today } = useApp(); const first = mondayOf(`${date.slice(0, 7)}-01`); const weeks = addDays(first, 35).slice(0, 7) === date.slice(0, 7) ? 6 : 5;
  return <div className="overflow-hidden rounded-lg border bg-surface"><div className="grid grid-cols-7 border-b">{DAYS.map((d) => <span key={d} className="py-2 text-center text-sm text-muted">{d}</span>)}</div><div className="grid grid-cols-7">{Array.from({ length: weeks * 7 }, (_, i) => { const d = addDays(first, i); const l = items.filter((a) => parisDate(a.starts_at) === d); const n = tasks.filter((t) => t.due_date === d).length; const out = d.slice(0, 7) !== date.slice(0, 7);
    return <div key={d} className={cn("min-h-[calc((100dvh-250px)/6)] min-w-0 p-1.5", i % 7 && "border-l", i > 6 && "border-t", out && "bg-canvas/70")}><button type="button" onClick={() => onDay(d)} className={cn("num mb-1 grid h-6 min-w-6 place-items-center rounded-full px-1 text-sm hover:bg-sunken", d === today ? "bg-brand font-semibold text-white hover:bg-brand-hover" : out ? "text-muted" : "font-medium")} aria-label={dateLong(d)}>{Number(d.slice(8))}</button><div className="space-y-0.5">{l.slice(0, 3).map((a) => { const c = APPOINTMENT_COLOR[a.type]; return <button key={a.id} type="button" onClick={() => onOpen(a.id)} className="flex w-full items-center gap-1 truncate rounded px-1.5 py-0.5 text-left text-xs" style={{ background: c.bg, color: c.text }}><span className="num shrink-0 opacity-80">{time(a.starts_at)}</span><span className="truncate font-medium">{a.contacts?.display_name ?? a.title}</span></button>; })}{l.length > 3 && <button type="button" onClick={() => onDay(d)} className="px-1.5 text-xs text-muted hover:text-brand-ink">et {l.length - 3} de plus</button>}{n > 0 && l.length < 3 && <Link href="/taches" className="block px-1.5 text-xs text-muted hover:text-brand-ink">{n} tâche{n > 1 ? "s" : ""}</Link>}</div></div>; })}</div></div>;
}

function Mobile({ date, items, tasks, go, step, onOpen, add, team, pending }: { date: string; items: Item[]; tasks: Task[]; go: (d: string) => void; step: (n: number) => void; onOpen: (id: string) => void; add: () => void; team: boolean; pending: boolean }) {
  const { today } = useApp(); const mon = mondayOf(date); const l = items.filter((a) => parisDate(a.starts_at) === date); const t = tasks.filter((x) => x.due_date === date); const x0 = useRef(0);
  return (
    <div className="md:hidden"><div className="mb-3 flex items-center justify-between"><p className="font-medium">{cap(monthYear(date))}</p><span className="flex items-center gap-1">{date !== today && <Button size="sm" variant="ghost" onClick={() => go(today)}>Aujourd’hui</Button>}<Button size="iconSm" variant="ghost" aria-label="Semaine précédente" onClick={() => step(-1)}><ChevronLeft /></Button><Button size="iconSm" variant="ghost" aria-label="Semaine suivante" onClick={() => step(1)}><ChevronRight /></Button></span></div>
      <div className="mb-5 grid grid-cols-7" onTouchStart={(e) => { x0.current = e.touches[0].clientX; }} onTouchEnd={(e) => { const d = e.changedTouches[0].clientX - x0.current; if (Math.abs(d) > 60) step(d < 0 ? 1 : -1); }}>{DAYS.map((n, i) => { const d = addDays(mon, i); const has = items.some((a) => parisDate(a.starts_at) === d); return <button key={d} type="button" onClick={() => go(d)} aria-current={d === date ? "date" : undefined} className="flex flex-col items-center gap-1 py-1"><span className="text-xs text-muted">{n}</span><span className={cn("num grid size-10 place-items-center rounded-full font-medium", d === date ? "bg-navy text-white" : d === today ? "text-brand-ink ring-1 ring-inset ring-brand" : "")}>{Number(d.slice(8))}</span><span className={cn("size-1 rounded-full", has ? "bg-brand" : "bg-transparent")} /></button>; })}</div>
      <p className="mb-2 text-sm font-medium text-muted">{cap(dateLong(date))}</p>
      <div className={cn("transition-opacity", pending && "opacity-50")}>{l.length ? <ol className="divide-y overflow-hidden rounded-lg border bg-surface">{l.map((a) => <li key={a.id}><button type="button" onClick={() => onOpen(a.id)} className="flex w-full items-center gap-3 px-4 py-3.5 text-left active:bg-canvas"><span className="num w-14 shrink-0 whitespace-nowrap"><span className="block font-medium">{time(a.starts_at)}</span><span className="block text-xs text-muted">{time(a.ends_at)}</span></span><span className="w-1 self-stretch rounded-full" style={{ background: APPOINTMENT_COLOR[a.type].bar }} /><span className="min-w-0"><span className="block truncate font-medium">{a.contacts?.display_name ?? a.title}</span><span className="block truncate text-sm text-muted">{label(APPOINTMENT_TYPE, a.type)}{a.properties && ` · ${propertyFull(a.properties)}`}{team && <> · <MemberName id={a.assigned_to} /></>}</span></span></button></li>)}</ol> : <div className="rounded-lg border bg-surface"><EmptyState className="py-9" icon={CalendarCheck} title="Journée libre" action={<Button onClick={add}><Plus />Rendez-vous</Button>} /></div>}
        {!!t.length && <><p className="mb-2 mt-5 text-sm font-medium text-muted">À faire</p><div className="divide-y overflow-hidden rounded-lg border bg-surface">{t.map((x) => <Link key={x.id} href={`/taches?ouvrir=${x.id}`} className="block px-4 py-3 active:bg-canvas">{x.title}</Link>)}</div></>}</div></div>
  );
}

function Detail({ a, onClose }: { a: Item | null; onClose: () => void }) {
  const now = useNow(); const edit = useEditAppointment(); const { run, busy } = useRun(); const confirm = useConfirm(); const [keep, setKeep] = useState<Item | null>(null); if (a && a !== keep) setKeep(a); const x = a ?? keep; if (!x) return null;
  const c = APPOINTMENT_COLOR[x.type]; const place = x.location || [x.properties?.address, x.properties?.postal_code, x.properties?.city].filter(Boolean).join(" "); const past = Date.parse(x.starts_at) < now;
  return (
    <Sheet open={!!a} onOpenChange={(o) => !o && onClose()} title={x.contacts?.display_name ?? x.title} width="md:w-[420px]" footer={<><Button variant="dangerGhost" size="icon" aria-label="Supprimer" className="mr-auto" onClick={async () => { if (await confirm({ title: "Supprimer ce rendez-vous ?", body: x.visits?.visit_reports ? "Le compte rendu de la visite sera supprimé aussi. Pour garder une trace, annulez plutôt le rendez-vous." : "Pour garder une trace dans l’historique, annulez plutôt le rendez-vous.", confirm: "Supprimer", danger: true })) run(() => deleteRecord("appointments", x.id), "Rendez-vous supprimé", (r) => r.ok && onClose()); }}><Trash2 /></Button><Button onClick={() => { onClose(); void edit(x.id); }}><Pencil />Modifier</Button>{x.visits && <Button variant="primary" asChild><Link href={past || x.visits.visit_reports ? `/visites/${x.visits.id}` : `/visites/${x.visits.id}/terrain`}><Footprints />{x.visits.visit_reports ? "Voir la visite" : past ? "Compte rendu" : "Démarrer la visite"}</Link></Button>}</>}>
      <div className="space-y-5"><div className="flex items-center gap-2"><span className="rounded-md px-2 py-1 text-sm font-medium" style={{ background: c.bg, color: c.text }}>{label(APPOINTMENT_TYPE, x.type)}</span>{x.status !== "planifie" && <Badge tone={x.status === "annule" ? "neutral" : "ok"}>{label(APPOINTMENT_STATUS, x.status)}</Badge>}</div>
        <div><p className="font-medium">{cap(dateLong(x.starts_at))}</p><p className="num text-ink-2">{time(x.starts_at)} à {time(x.ends_at)}</p></div>
        {x.contacts && <div className="flex items-center justify-between gap-3 border-t pt-4"><div className="min-w-0"><p className="text-xs text-muted">Client</p><Link href={`/clients/${x.contacts.id}`} className="block truncate hover:text-brand-ink">{x.contacts.display_name}</Link></div>{x.contacts.phone && <Button size="sm" asChild><a href={`tel:${x.contacts.phone}`}><Phone />Appeler</a></Button>}</div>}
        {x.properties && <div className="border-t pt-4"><p className="text-xs text-muted">Bien</p><Link href={`/biens/${x.properties.id}`} className="hover:text-brand-ink">{propertyFull(x.properties)}</Link></div>}
        {place && <div className="flex items-center justify-between gap-3 border-t pt-4"><div className="min-w-0"><p className="text-xs text-muted">Lieu</p><p>{place}</p></div><Button size="sm" asChild><a href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(place)}`} target="_blank" rel="noreferrer"><MapPin />Itinéraire</a></Button></div>}
        {x.notes && <div className="border-t pt-4"><p className="text-xs text-muted">Notes</p><p className="whitespace-pre-line">{x.notes}</p></div>}<p className="border-t pt-4 text-sm text-muted">Suivi par <MemberName id={x.assigned_to} fallback="personne" /></p>
        {x.status !== "termine" && <div className="flex gap-2">{x.status === "planifie" && <Button size="sm" loading={busy} onClick={() => run(() => setAppointmentStatus(x.id, "confirme"), "Rendez-vous confirmé")}><CalendarCheck />Marquer confirmé</Button>}{x.status !== "annule" ? <Button size="sm" variant="ghost" loading={busy} onClick={async () => { if (await confirm({ title: "Annuler ce rendez-vous ?", body: "Il reste dans l’historique. Pensez à prévenir votre client.", confirm: "Annuler le rendez-vous", danger: true })) run(() => setAppointmentStatus(x.id, "annule"), "Rendez-vous annulé", (r) => r.ok && onClose()); }}><CalendarX2 />Annuler</Button> : <Button size="sm" loading={busy} onClick={() => run(() => setAppointmentStatus(x.id, "planifie"), "Rendez-vous rétabli")}>Rétablir</Button>}</div>}</div>
    </Sheet>
  );
}
