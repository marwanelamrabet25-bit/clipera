"use client";
import { ArrowLeft, Check, Home, MapPin, RefreshCw, Scissors } from "lucide-react";
import Link from "next/link";
import { useActionState, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { submitBooking, type BookingFormState } from "@/app/reserver/actions";
import { Button, buttonClass } from "@/components/ui/button";
import { Field, FormError, Input, Textarea } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/cn";
import { dateTimeLong, dayLong, duration, euros, hour } from "@/lib/format";
import type { Promotion, Service } from "@/lib/types";

type Slot = { start: string; label: string; priceCents: number; promo: boolean };
type Day = { date: string; slots: Slot[] };
type Location = "salon" | "home";

const WEEKDAY = new Intl.DateTimeFormat("fr-FR", { weekday: "short", timeZone: "Europe/Paris" });
const MONTH = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "Europe/Paris" });
const dayNum = (ymd: string) => Number(ymd.slice(8, 10));
const noon = (ymd: string) => new Date(`${ymd}T12:00:00Z`);

export function BookingFlow({ services, homeEnabled, travel, locationLabel, formToken }: {
  services: Service[];
  promotions: Promotion[];
  homeEnabled: boolean;
  travel: { radiusKm: number | null; feeCents: number; cities: string[] };
  locationLabel: string;
  formToken: string;
}) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [serviceId, setServiceId] = useState(services[0]!.id);
  const [location, setLocation] = useState<Location | null>(null);
  const [days, setDays] = useState<Day[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [exhausted, setExhausted] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);
  // Saisie conservée : React réinitialise le formulaire après l'envoi, on la restaure en cas d'erreur.
  const [draft, setDraft] = useState<Record<string, string>>({});

  const service = services.find((s) => s.id === serviceId)!;

  const load = useCallback(async (loc: Location, from?: string, append = false) => {
    setLoading(true);
    setLoadError(null);
    try {
      const qs = new URLSearchParams({ service: serviceId, lieu: loc, jours: "21", ...(from ? { du: from } : {}) });
      const res = await fetch(`/api/disponibilites?${qs}`, { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as { days: Day[] };
      setExhausted(data.days.length < 21);
      setDays((prev) => {
        const next = append ? [...prev, ...data.days.filter((d) => !prev.some((p) => p.date === d.date))] : data.days;
        return next;
      });
      if (!append) {
        const first = data.days.find((d) => d.slots.length > 0);
        setSelectedDay(first?.date ?? data.days[0]?.date ?? null);
      }
    } catch {
      setLoadError("Impossible de charger les disponibilités. Vérifie ta connexion.");
    } finally {
      setLoading(false);
    }
  }, [serviceId]);

  const go = (s: 1 | 2 | 3) => {
    setStep(s);
    requestAnimationFrame(() => topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const chooseLocation = (loc: Location) => {
    setLocation(loc);
    setSlot(null);
    void load(loc);
    go(2);
  };

  const [state, action, pending] = useActionState<BookingFormState, FormData>(async (prev, form) => {
    const r = await submitBooking(prev, form);
    // Créneau pris entre-temps : retour au choix de l'horaire avec des disponibilités à jour.
    const loc = form.get("location_type");
    if (r.status === "error" && r.slotTaken && (loc === "salon" || loc === "home")) {
      setSlot(null);
      void load(loc);
      go(2);
    }
    return r;
  }, { status: "idle" });

  useEffect(() => {
    if (state.status === "success") topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [state]);

  const current = days.find((d) => d.date === selectedDay);
  const anySlot = days.some((d) => d.slots.length > 0);
  const travelFee = location === "home" ? travel.feeCents : 0;

  if (state.status === "success") {
    return <Success state={state} service={service} locationLabel={locationLabel} />;
  }

  return (
    <div ref={topRef} className="scroll-mt-6 rounded-md border border-line bg-surface">
      <StepHeader step={step} onBack={step > 1 ? () => go((step - 1) as 1 | 2) : undefined} />

      {step === 1 && (
        <div className="space-y-3 p-4 sm:p-5">
          {services.length > 1 && (
            <div className="mb-4 grid gap-2">
              {services.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setServiceId(s.id)}
                  className={cn(
                    "flex items-center justify-between rounded-md border px-4 py-3 text-left transition-colors",
                    s.id === serviceId ? "border-fg bg-raised" : "border-line-strong hover:bg-raised",
                  )}
                >
                  <span className="text-sm font-medium">{s.name}</span>
                  <span className="text-[13px] text-fg-3">{duration(s.duration_minutes)}</span>
                </button>
              ))}
            </div>
          )}
          <LocationOption
            icon={Scissors}
            title="Chez MWN BARBER"
            description={`${locationLabel.split("·")[0]!.trim()} · adresse exacte envoyée après confirmation`}
            onClick={() => chooseLocation("salon")}
          />
          {homeEnabled && (
            <LocationOption
              icon={Home}
              title="À domicile"
              description={[
                travel.radiusKm ? `Dans un rayon de ${String(travel.radiusKm).replace(".", ",")} km` : travel.cities.length ? `Communes desservies : ${travel.cities.slice(0, 3).join(", ")}${travel.cities.length > 3 ? "…" : ""}` : "Je me déplace chez toi",
                travel.feeCents > 0 ? `+ ${euros(travel.feeCents)} de déplacement` : "sans frais de déplacement",
              ].join(" · ")}
              onClick={() => chooseLocation("home")}
            />
          )}
        </div>
      )}

      {step === 2 && location && (
        <div className="p-4 sm:p-5">
          {loading && days.length === 0 ? (
            <div className="flex items-center justify-center gap-2 py-16 text-sm text-fg-3"><Spinner /> Recherche des créneaux…</div>
          ) : loadError ? (
            <div className="py-10 text-center">
              <p className="text-sm text-fg-2">{loadError}</p>
              <Button className="mt-4" icon={<RefreshCw className="size-4" />} onClick={() => load(location)}>Réessayer</Button>
            </div>
          ) : !anySlot && exhausted ? (
            <div className="py-12 text-center">
              <p className="text-sm font-medium text-fg">Aucun créneau disponible pour le moment.</p>
              <p className="mt-1 text-[13px] text-fg-3">De nouveaux horaires sont ouverts régulièrement.</p>
            </div>
          ) : (
            <>
              <DayStrip
                days={days}
                selected={selectedDay}
                onSelect={(d) => { setSelectedDay(d); setSlot(null); }}
                onMore={!exhausted ? () => load(location, nextDay(days[days.length - 1]!.date), true) : undefined}
                loadingMore={loading}
              />
              <div className="mt-5">
                {current && current.slots.length > 0 ? (
                  <SlotGrid slots={current.slots} selected={slot?.start ?? null} onSelect={setSlot} />
                ) : (
                  <p className="py-8 text-center text-sm text-fg-3">Aucun créneau libre ce jour-là.</p>
                )}
              </div>
              {state.status === "error" && state.slotTaken && <div className="mt-4"><FormError message={state.message} /></div>}
              <div className="sticky bottom-0 -mx-4 mt-5 border-t border-line bg-surface/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur sm:-mx-5 sm:px-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0 text-sm">
                    {slot ? (
                      <>
                        <p className="truncate font-medium text-fg">{dayLong(slot.start)} · {hour(slot.start)}</p>
                        <p className="text-[13px] text-fg-3">
                          {euros(slot.priceCents + travelFee)}
                          {slot.promo && <> · offre (au lieu de {euros(service.price_cents + travelFee)})</>}
                        </p>
                      </>
                    ) : (
                      <p className="text-fg-3">Choisis un horaire</p>
                    )}
                  </div>
                  <Button variant="primary" size="lg" disabled={!slot} onClick={() => go(3)}>Continuer</Button>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {step === 3 && location && slot && (
        <form
          action={action}
          className="p-4 sm:p-5"
          noValidate
          onSubmit={(e) => {
            setDraft(Object.fromEntries([...new FormData(e.currentTarget).entries()].map(([k, v]) => [k, String(v)])));
          }}
        >
          <Summary service={service} slot={slot} location={location} travelFee={travelFee} locationLabel={locationLabel} onEdit={() => go(2)} />
          <input type="hidden" name="service_id" value={service.id} />
          <input type="hidden" name="starts_at" value={slot.start} />
          <input type="hidden" name="location_type" value={location} />
          <input type="hidden" name="form_token" value={formToken} />
          {/* Champ piège : invisible pour les personnes, rempli par les robots. */}
          <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden="true">
            <label>Site web <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" /></label>
          </div>

          <div className="mt-6 grid gap-4">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Prénom" htmlFor="first_name" error={fieldError(state, "first_name")}>
                <Input id="first_name" name="first_name" defaultValue={draft.first_name} autoComplete="given-name" required maxLength={60} aria-invalid={!!fieldError(state, "first_name")} />
              </Field>
              <Field label="Nom" htmlFor="last_name" error={fieldError(state, "last_name")}>
                <Input id="last_name" name="last_name" defaultValue={draft.last_name} autoComplete="family-name" required maxLength={60} aria-invalid={!!fieldError(state, "last_name")} />
              </Field>
            </div>
            <Field label="E-mail" htmlFor="email" error={fieldError(state, "email")} hint="Pour recevoir la réponse et le lien de confirmation.">
              <Input id="email" name="email" defaultValue={draft.email} type="email" inputMode="email" autoComplete="email" autoCapitalize="none" required aria-invalid={!!fieldError(state, "email")} />
            </Field>
            <Field label="Téléphone" htmlFor="phone" error={fieldError(state, "phone")}>
              <Input id="phone" name="phone" defaultValue={draft.phone} type="tel" inputMode="tel" autoComplete="tel" required placeholder="06 12 34 56 78" aria-invalid={!!fieldError(state, "phone")} />
            </Field>
            {location === "home" && (
              <>
                <Field label="Adresse" htmlFor="address_line" error={fieldError(state, "address_line")}>
                  <Input id="address_line" name="address_line" defaultValue={draft.address_line} autoComplete="address-line1" placeholder="Numéro et nom de rue" required aria-invalid={!!fieldError(state, "address_line")} />
                </Field>
                <div className="grid grid-cols-[120px_1fr] gap-3">
                  <Field label="Code postal" htmlFor="postal_code" error={fieldError(state, "postal_code")}>
                    <Input id="postal_code" name="postal_code" defaultValue={draft.postal_code} inputMode="numeric" autoComplete="postal-code" maxLength={5} required aria-invalid={!!fieldError(state, "postal_code")} />
                  </Field>
                  <Field label="Ville" htmlFor="city" error={fieldError(state, "city")}>
                    <Input id="city" name="city" defaultValue={draft.city} autoComplete="address-level2" required aria-invalid={!!fieldError(state, "city")} />
                  </Field>
                </div>
              </>
            )}
            <Field label="Commentaire" htmlFor="comment" optional error={fieldError(state, "comment")}>
              <Textarea id="comment" name="comment" defaultValue={draft.comment} rows={3} maxLength={1000} placeholder="Une précision utile pour ton rendez-vous" />
            </Field>
          </div>

          {state.status === "error" && !state.slotTaken && <div className="mt-5"><FormError message={state.message} /></div>}

          <p className="mt-5 text-xs leading-relaxed text-fg-3">
            Tes coordonnées servent uniquement à gérer ce rendez-vous. <Link href="/confidentialite" className="underline underline-offset-2 hover:text-fg-2">En savoir plus</Link>
          </p>
          <div className="sticky bottom-0 -mx-4 mt-4 border-t border-line bg-surface/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur sm:-mx-5 sm:px-5">
            <Button type="submit" variant="primary" size="lg" loading={pending} className="w-full tracking-[0.06em]">
              ENVOYER MA DEMANDE
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}

function fieldError(state: BookingFormState, key: string) {
  return state.status === "error" ? state.fields?.[key] ?? null : null;
}

function nextDay(ymd: string) {
  const d = new Date(`${ymd}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

const STEPS = ["Lieu", "Date et heure", "Coordonnées"];

function StepHeader({ step, onBack }: { step: number; onBack?: () => void }) {
  return (
    <div className="flex h-14 items-center gap-2 border-b border-line px-2 sm:px-3">
      {onBack ? (
        <button type="button" onClick={onBack} className="inline-flex size-10 items-center justify-center rounded-sm text-fg-2 hover:bg-raised hover:text-fg" aria-label="Étape précédente">
          <ArrowLeft className="size-[18px]" />
        </button>
      ) : (
        <span className="w-2" />
      )}
      <div className="flex min-w-0 flex-1 items-baseline gap-3">
        <span className="figure text-sm text-fg-3">{String(step).padStart(2, "0")}</span>
        <h1 className="truncate text-[15px] font-semibold text-fg">{STEPS[step - 1]}</h1>
      </div>
      <div className="flex gap-1 pr-3" aria-label={`Étape ${step} sur 3`}>
        {[1, 2, 3].map((i) => (
          <span key={i} className={cn("h-1 w-5 rounded-full", i <= step ? "bg-fg" : "bg-line-strong")} />
        ))}
      </div>
    </div>
  );
}

function LocationOption({ icon: Icon, title, description, onClick }: { icon: typeof MapPin; title: string; description: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex w-full items-center gap-4 rounded-md border border-line-strong px-4 py-4 text-left transition-colors hover:border-fg-3 hover:bg-raised active:bg-overlay"
    >
      <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-sm border border-line-strong text-fg-2 group-hover:text-fg">
        <Icon className="size-[18px]" strokeWidth={1.75} />
      </span>
      <span className="min-w-0">
        <span className="block text-[15px] font-semibold text-fg">{title}</span>
        <span className="mt-0.5 block text-[13px] leading-snug text-fg-3">{description}</span>
      </span>
    </button>
  );
}

function DayStrip({ days, selected, onSelect, onMore, loadingMore }: {
  days: Day[]; selected: string | null; onSelect: (d: string) => void; onMore?: () => void; loadingMore: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const month = selected ? MONTH.format(noon(selected)) : "";
  return (
    <div>
      <p className="mb-3 text-[13px] font-medium capitalize text-fg-2">{month}</p>
      <div ref={ref} className="scrollbar-none -mx-4 flex snap-x gap-1.5 overflow-x-auto px-4 pb-1 sm:-mx-5 sm:px-5">
        {days.map((d) => {
          const available = d.slots.length > 0;
          const active = d.date === selected;
          return (
            <button
              key={d.date}
              type="button"
              disabled={!available}
              onClick={() => onSelect(d.date)}
              aria-pressed={active}
              aria-label={`${dayLong(noon(d.date))}${available ? `, ${d.slots.length} créneaux` : ", complet"}`}
              className={cn(
                "flex h-[66px] w-[52px] shrink-0 snap-start flex-col items-center justify-center rounded-md border transition-colors",
                active ? "border-fg bg-fg text-on-light" : available ? "border-line-strong text-fg hover:bg-raised" : "border-line text-fg-3/50",
              )}
            >
              <span className={cn("text-[11px] uppercase tracking-wide", active ? "text-on-light/70" : "text-fg-3")}>{WEEKDAY.format(noon(d.date)).replace(".", "")}</span>
              <span className="figure mt-0.5 text-xl leading-none">{dayNum(d.date)}</span>
              <span className={cn("mt-1 size-1 rounded-full", available ? (active ? "bg-on-light/50" : "bg-fg-3") : "bg-transparent")} />
            </button>
          );
        })}
        {onMore && (
          <button
            type="button"
            onClick={onMore}
            disabled={loadingMore}
            className="flex h-[66px] shrink-0 items-center justify-center rounded-md border border-dashed border-line-strong px-3 text-[13px] text-fg-2 hover:bg-raised"
          >
            {loadingMore ? <Spinner /> : "Plus tard"}
          </button>
        )}
      </div>
    </div>
  );
}

function SlotGrid({ slots, selected, onSelect }: { slots: Slot[]; selected: string | null; onSelect: (s: Slot) => void }) {
  const groups = useMemo(() => {
    const g: { label: string; items: Slot[] }[] = [
      { label: "Matin", items: [] },
      { label: "Après-midi", items: [] },
      { label: "Soir", items: [] },
    ];
    for (const s of slots) {
      const h = Number(s.label.slice(0, 2));
      g[h < 12 ? 0 : h < 17 ? 1 : 2]!.items.push(s);
    }
    return g.filter((x) => x.items.length);
  }, [slots]);
  return (
    <div className="space-y-5">
      {groups.map((g) => (
        <div key={g.label}>
          <p className="eyebrow mb-2">{g.label}</p>
          <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-5">
            {g.items.map((s) => {
              const active = s.start === selected;
              return (
                <button
                  key={s.start}
                  type="button"
                  onClick={() => onSelect(s)}
                  aria-pressed={active}
                  className={cn(
                    "h-11 rounded-sm border text-sm font-medium tnum transition-colors",
                    active ? "border-fg bg-fg text-on-light" : "border-line-strong text-fg hover:bg-raised",
                  )}
                >
                  {s.label.replace(":", "h")}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

function Summary({ service, slot, location, travelFee, locationLabel, onEdit }: {
  service: Service; slot: Slot; location: Location; travelFee: number; locationLabel: string; onEdit: () => void;
}) {
  return (
    <div className="rounded-md border border-line bg-raised/60 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[15px] font-semibold text-fg">{dateTimeLong(slot.start)}</p>
          <p className="mt-1 text-[13px] text-fg-3">
            {service.name} · {duration(service.duration_minutes)} · {location === "home" ? "À domicile" : `Chez MWN BARBER, ${locationLabel.split("·")[0]!.trim()}`}
          </p>
        </div>
        <button type="button" onClick={onEdit} className="text-[13px] font-medium text-fg-2 underline decoration-line-strong underline-offset-4 hover:text-fg">
          Modifier
        </button>
      </div>
      <div className="mt-3 flex items-baseline gap-2 border-t border-line pt-3">
        <span className="figure text-2xl text-fg">{euros(slot.priceCents + travelFee)}</span>
        {slot.promo && <span className="text-[13px] text-fg-3 line-through">{euros(service.price_cents + travelFee)}</span>}
        {travelFee > 0 && <span className="text-[13px] text-fg-3">dont {euros(travelFee)} de déplacement</span>}
      </div>
    </div>
  );
}

function Success({ state, service, locationLabel }: { state: Extract<BookingFormState, { status: "success" }>; service: Service; locationLabel: string }) {
  return (
    <div className="rounded-md border border-line bg-surface p-6 sm:p-8" role="status">
      <span className="inline-flex size-10 items-center justify-center rounded-full border border-line-strong text-fg">
        <Check className="size-5" strokeWidth={2} />
      </span>
      <h1 className="display mt-5 text-2xl text-fg">Demande envoyée</h1>
      <p className="mt-2 text-sm leading-relaxed text-fg-2">
        Elle est <strong className="font-semibold text-fg">en attente de validation</strong> par MWN BARBER. Tu recevras un e-mail dès
        qu&apos;elle sera acceptée, avec un lien pour confirmer définitivement ton rendez-vous.
      </p>
      <dl className="mt-6 divide-y divide-line border-y border-line text-sm">
        <div className="flex justify-between gap-4 py-3"><dt className="text-fg-3">Date</dt><dd className="text-right text-fg">{dateTimeLong(state.startsAt)}</dd></div>
        <div className="flex justify-between gap-4 py-3"><dt className="text-fg-3">Prestation</dt><dd className="text-right text-fg">{service.name}</dd></div>
        <div className="flex justify-between gap-4 py-3"><dt className="text-fg-3">Lieu</dt><dd className="text-right text-fg">{state.location === "home" ? "À domicile" : `Chez MWN BARBER · ${locationLabel.split("·")[0]!.trim()}`}</dd></div>
        <div className="flex justify-between gap-4 py-3"><dt className="text-fg-3">Prix</dt><dd className="text-right text-fg">{euros(state.priceCents + state.travelFeeCents)}</dd></div>
        <div className="flex justify-between gap-4 py-3"><dt className="text-fg-3">Référence</dt><dd className="text-right font-medium tnum text-fg">{state.reference}</dd></div>
      </dl>
      <div className="mt-6 flex flex-col gap-2 sm:flex-row">
        <a href={state.trackingUrl} className={buttonClass("primary", "lg", "sm:flex-1")}>Suivre ma demande</a>
        <a href="/reserver" className={buttonClass("secondary", "lg", "sm:flex-1")}>Nouvelle demande</a>
      </div>
    </div>
  );
}
