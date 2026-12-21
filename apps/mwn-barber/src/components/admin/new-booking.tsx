"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Search, X } from "lucide-react";
import { createBooking, searchClients, type CreateBookingInput } from "@/app/admin/actions/bookings";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, FormError, Input, Select, Textarea } from "@/components/ui/field";
import { Dialog } from "@/components/ui/dialog";
import { Segmented } from "@/components/ui/segmented";
import { useToast } from "@/components/ui/toast";
import { priceFor } from "@/lib/offer";
import { formatPhone } from "@/lib/phone";
import { localToInstant, localYmd } from "@/lib/time";
import type { Promotion, Service } from "@/lib/types";

export type NewBookingPrefill = {
  date?: string;
  time?: string;
  clientId?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  email?: string;
};

type Ctx = { open: (prefill?: NewBookingPrefill) => void };
const NewBookingCtx = createContext<Ctx | null>(null);

export function useNewBooking(): Ctx {
  const ctx = useContext(NewBookingCtx);
  if (!ctx) throw new Error("useNewBooking doit être utilisé dans <NewBookingProvider>");
  return ctx;
}

export type NewBookingConfig = { services: Service[]; promotions: Promotion[]; homeEnabled: boolean; travelFeeCents: number };

export function NewBookingProvider({ config, children }: { config: NewBookingConfig; children: ReactNode }) {
  const [prefill, setPrefill] = useState<NewBookingPrefill | null>(null);
  const [key, setKey] = useState(0);
  const open = useCallback((p: NewBookingPrefill = {}) => {
    setPrefill(p);
    setKey((k) => k + 1);
  }, []);
  const value = useMemo(() => ({ open }), [open]);
  return (
    <NewBookingCtx.Provider value={value}>
      {children}
      <Dialog open={prefill !== null} onClose={() => setPrefill(null)} title="Ajouter un rendez-vous" description="Rendez-vous pris par téléphone, en direct ou par message." size="lg">
        {prefill && <NewBookingForm key={key} config={config} prefill={prefill} onDone={() => setPrefill(null)} />}
      </Dialog>
    </NewBookingCtx.Provider>
  );
}

type ClientHit = { id: string; first_name: string; last_name: string; email: string | null; phone: string | null };

function nextQuarter(): { date: string; time: string } {
  const d = new Date(Date.now() + 60 * 60_000);
  const ymd = localYmd(d);
  const [h, m] = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(d).split(":").map(Number);
  const mins = Math.ceil(((h ?? 0) * 60 + (m ?? 0)) / 15) * 15;
  return { date: ymd, time: `${String(Math.floor(mins / 60) % 24).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}` };
}

function NewBookingForm({ config, prefill, onDone }: { config: NewBookingConfig; prefill: NewBookingPrefill; onDone: () => void }) {
  const toast = useToast();
  const router = useRouter();
  const [pending, start] = useTransition();
  const fallback = nextQuarter();
  const firstService = config.services[0];

  const [v, setV] = useState({
    clientId: prefill.clientId ?? "",
    firstName: prefill.firstName ?? "",
    lastName: prefill.lastName ?? "",
    phone: prefill.phone ? formatPhone(prefill.phone) : "",
    email: prefill.email ?? "",
    date: prefill.date ?? fallback.date,
    time: prefill.time ?? fallback.time,
    serviceId: firstService?.id ?? "",
    duration: String(firstService?.duration_minutes ?? 30),
    price: "",
    location: "salon" as "salon" | "home",
    address: "",
    postalCode: "",
    city: "",
    note: "",
    status: "confirmed" as "confirmed" | "accepted" | "completed",
    sendEmail: false,
  });
  const [priceTouched, setPriceTouched] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [canForce, setCanForce] = useState(false);
  const set = <K extends keyof typeof v>(k: K, value: (typeof v)[K]) => {
    setV((s) => ({ ...s, [k]: value }));
    setErrors((e) => (e[k as string] ? { ...e, [k as string]: "" } : e));
    setCanForce(false);
  };

  const service = config.services.find((s) => s.id === v.serviceId) ?? firstService;
  const offer = useMemo(() => {
    if (!service || !/^\d{4}-\d{2}-\d{2}$/.test(v.date) || !/^\d{2}:\d{2}$/.test(v.time)) return null;
    return priceFor(service, config.promotions, localToInstant(v.date, v.time));
  }, [service, config.promotions, v.date, v.time]);
  const autoPrice = offer ? (offer.priceCents / 100).toString() : "";
  const price = priceTouched ? v.price : autoPrice;

  // Le statut « terminé » n'a de sens que pour un rendez-vous passé ; « à confirmer » exige un e-mail.
  const startsAt = /^\d{4}-\d{2}-\d{2}$/.test(v.date) && /^\d{2}:\d{2}$/.test(v.time) ? localToInstant(v.date, v.time) : null;
  // Heure d'ouverture du formulaire : suffit pour savoir si le rendez-vous saisi est déjà passé.
  const [openedAt] = useState(() => Date.now());
  const inPast = startsAt ? startsAt.getTime() < openedAt : false;
  const hasEmail = v.email.trim().length > 0;

  function submit(force = false) {
    setFormError(null);
    const input: CreateBookingInput = {
      clientId: v.clientId,
      firstName: v.firstName,
      lastName: v.lastName,
      phone: v.phone,
      email: v.email.trim(),
      date: v.date,
      time: v.time,
      duration: v.duration,
      serviceId: v.serviceId,
      price: price.replace(",", "."),
      location: v.location,
      address: v.address,
      postalCode: v.postalCode,
      city: v.city,
      note: v.note,
      status: v.status,
      sendEmail: v.status === "accepted" ? true : v.sendEmail && hasEmail,
    };
    start(async () => {
      const r = await createBooking(input, force);
      if (!r.ok) {
        setErrors(r.fieldErrors ?? {});
        setFormError(r.error);
        setCanForce(Boolean(r.canForce));
        return;
      }
      toast.success("Rendez-vous ajouté", r.data?.reference ? `Référence ${r.data.reference}` : undefined);
      onDone();
      if (r.data?.id) router.push(`/admin/reservations/${r.data.id}`);
    });
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit(false);
      }}
      className="space-y-5 pt-1"
      noValidate
    >
      <ClientPicker
        selected={v.clientId ? { id: v.clientId, label: `${v.firstName} ${v.lastName}`.trim() } : null}
        onPick={(c) => {
          setV((s) => ({ ...s, clientId: c.id, firstName: c.first_name, lastName: c.last_name, phone: c.phone ? formatPhone(c.phone) : "", email: c.email ?? "" }));
          setErrors({});
        }}
        onClear={() => setV((s) => ({ ...s, clientId: "" }))}
      />

      <div className="grid grid-cols-2 gap-3">
        <Field label="Prénom" htmlFor="nb-first" error={errors.firstName}>
          <Input id="nb-first" value={v.firstName} onChange={(e) => set("firstName", e.target.value)} autoComplete="off" aria-invalid={!!errors.firstName} />
        </Field>
        <Field label="Nom" htmlFor="nb-last" error={errors.lastName}>
          <Input id="nb-last" value={v.lastName} onChange={(e) => set("lastName", e.target.value)} autoComplete="off" aria-invalid={!!errors.lastName} />
        </Field>
        <Field label="Téléphone" htmlFor="nb-phone" error={errors.phone}>
          <Input id="nb-phone" type="tel" inputMode="tel" value={v.phone} onChange={(e) => set("phone", e.target.value)} autoComplete="off" aria-invalid={!!errors.phone} />
        </Field>
        <Field label="E-mail" htmlFor="nb-email" optional error={errors.email}>
          <Input id="nb-email" type="email" inputMode="email" autoCapitalize="none" value={v.email} onChange={(e) => set("email", e.target.value)} autoComplete="off" aria-invalid={!!errors.email} />
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Field label="Date" htmlFor="nb-date" error={errors.date}>
          <Input id="nb-date" type="date" value={v.date} onChange={(e) => set("date", e.target.value)} aria-invalid={!!errors.date} />
        </Field>
        <Field label="Heure" htmlFor="nb-time" error={errors.time}>
          <Input id="nb-time" type="time" step={300} value={v.time} onChange={(e) => set("time", e.target.value)} aria-invalid={!!errors.time} />
        </Field>
        <Field label="Durée (min)" htmlFor="nb-duration" error={errors.duration} className="col-span-2 sm:col-span-1">
          <Input id="nb-duration" type="number" inputMode="numeric" min={5} max={480} step={5} value={v.duration} onChange={(e) => set("duration", e.target.value)} aria-invalid={!!errors.duration} />
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Prestation" htmlFor="nb-service" error={errors.serviceId}>
          <Select
            id="nb-service"
            value={v.serviceId}
            onChange={(e) => {
              const s = config.services.find((x) => x.id === e.target.value);
              setV((st) => ({ ...st, serviceId: e.target.value, duration: s ? String(s.duration_minutes) : st.duration }));
            }}
          >
            {config.services.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </Select>
        </Field>
        <Field
          label="Prix (€)"
          htmlFor="nb-price"
          error={errors.price}
          hint={!priceTouched && offer?.promotion ? offer.promotion.label : priceTouched && price !== autoPrice ? <button type="button" className="underline underline-offset-2" onClick={() => setPriceTouched(false)}>Tarif normal : {autoPrice} €</button> : undefined}
        >
          <Input
            id="nb-price"
            inputMode="decimal"
            value={price}
            onChange={(e) => {
              setPriceTouched(true);
              set("price", e.target.value);
            }}
            aria-invalid={!!errors.price}
          />
        </Field>
      </div>

      <div className="space-y-3">
        <p className="text-[13px] font-medium text-fg-2">Lieu</p>
        <Segmented
          items={[
            { key: "salon", label: "Chez MWN BARBER" },
            { key: "home", label: "À domicile" },
          ]}
          active={v.location}
          onSelect={(k) => set("location", k as "salon" | "home")}
        />
        {v.location === "home" && (
          <div className="grid grid-cols-[1fr_1fr] gap-3 sm:grid-cols-[2fr_1fr_1.4fr]">
            <Field label="Adresse" htmlFor="nb-address" error={errors.address} className="col-span-2 sm:col-span-1">
              <Input id="nb-address" value={v.address} onChange={(e) => set("address", e.target.value)} autoComplete="off" aria-invalid={!!errors.address} />
            </Field>
            <Field label="Code postal" htmlFor="nb-postal" error={errors.postalCode}>
              <Input id="nb-postal" inputMode="numeric" maxLength={5} value={v.postalCode} onChange={(e) => set("postalCode", e.target.value)} aria-invalid={!!errors.postalCode} />
            </Field>
            <Field label="Ville" htmlFor="nb-city" error={errors.city}>
              <Input id="nb-city" value={v.city} onChange={(e) => set("city", e.target.value)} aria-invalid={!!errors.city} />
            </Field>
            {config.travelFeeCents > 0 && <p className="col-span-full text-[13px] text-fg-3">Frais de déplacement ajoutés : {(config.travelFeeCents / 100).toLocaleString("fr-FR")} €</p>}
          </div>
        )}
      </div>

      <Field label="Note interne" htmlFor="nb-note" optional hint="Visible uniquement par toi.">
        <Textarea id="nb-note" rows={2} value={v.note} onChange={(e) => set("note", e.target.value)} className="min-h-16" />
      </Field>

      <div className="space-y-3 rounded-md border border-line bg-raised/50 p-4">
        <Field label="Statut" htmlFor="nb-status">
          <Select id="nb-status" value={v.status} onChange={(e) => set("status", e.target.value as typeof v.status)}>
            <option value="confirmed">Confirmé</option>
            <option value="accepted">À confirmer par le client (envoie le lien par e-mail)</option>
            {inPast && <option value="completed">Terminé (rendez-vous passé)</option>}
          </Select>
        </Field>
        {v.status === "accepted" ? (
          <p className="text-[13px] text-fg-3">Le client reçoit un lien pour confirmer. Sans confirmation dans le délai prévu, le créneau est libéré.</p>
        ) : v.status === "confirmed" ? (
          <Checkbox
            label={hasEmail ? "Envoyer un e-mail de confirmation au client" : "Envoyer un e-mail de confirmation (ajoute une adresse e-mail)"}
            checked={v.sendEmail && hasEmail}
            disabled={!hasEmail}
            onChange={(e) => set("sendEmail", e.target.checked)}
          />
        ) : null}
      </div>

      {formError && (
        <div className="space-y-3">
          <FormError message={formError} />
          {canForce && (
            <div className="flex items-start gap-3 rounded-sm border border-line-strong p-3 text-[13px] text-fg-2">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-red" aria-hidden="true" />
              <div className="flex-1">
                Tu peux quand même l&apos;ajouter : la période bloquée ou l&apos;événement de ton agenda ne sera pas modifié.
                <div className="mt-2">
                  <Button type="button" size="sm" variant="secondary" loading={pending} onClick={() => submit(true)}>Ajouter quand même</Button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="safe-bottom sticky bottom-0 -mx-5 flex flex-col-reverse gap-2 border-t border-line bg-surface px-5 pt-3 pb-1 sm:flex-row sm:justify-end">
        <Button type="button" variant="ghost" onClick={onDone}>Annuler</Button>
        <Button type="submit" variant="primary" loading={pending}>Ajouter le rendez-vous</Button>
      </div>
    </form>
  );
}

function ClientPicker({ selected, onPick, onClear }: { selected: { id: string; label: string } | null; onPick: (c: ClientHit) => void; onClear: () => void }) {
  const [q, setQ] = useState("");
  // Résultat associé à la recherche qui l'a produit : tant qu'il ne correspond pas à la saisie, la recherche est en cours.
  const [result, setResult] = useState<{ q: string; hits: ClientHit[] }>({ q: "", hits: [] });
  const active = q.trim().length >= 2;
  const hits = active && result.q === q ? result.hits : [];
  const loading = active && result.q !== q;

  useEffect(() => {
    if (q.trim().length < 2) return;
    let cancelled = false;
    const t = setTimeout(async () => {
      const r = await searchClients(q).catch(() => []);
      if (!cancelled) setResult({ q, hits: r });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [q]);

  if (selected) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-sm border border-blue-line bg-blue-wash px-3 py-2.5 text-sm">
        <span className="text-fg">Fiche client : <strong className="font-semibold">{selected.label}</strong></span>
        <button type="button" onClick={onClear} className="inline-flex items-center gap-1 text-[13px] text-fg-2 hover:text-fg">
          <X className="size-3.5" aria-hidden="true" /> Nouveau client
        </button>
      </div>
    );
  }

  return (
    <div className="relative">
      <label htmlFor="nb-search" className="sr-only">Rechercher un client existant</label>
      <Search className="pointer-events-none absolute left-3 top-3.5 size-4 text-fg-3" aria-hidden="true" />
      <Input
        id="nb-search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Client existant : nom, téléphone ou e-mail"
        className="pl-9"
        autoComplete="off"
        role="combobox"
        aria-expanded={hits.length > 0}
        aria-controls="nb-search-results"
      />
      {q.trim().length >= 2 && (
        <div id="nb-search-results" role="listbox" className="mt-1 overflow-hidden rounded-sm border border-line-strong bg-overlay">
          {loading && hits.length === 0 ? (
            <p className="px-3 py-2.5 text-[13px] text-fg-3">Recherche…</p>
          ) : hits.length === 0 ? (
            <p className="px-3 py-2.5 text-[13px] text-fg-3">Aucune fiche trouvée : remplis les champs ci-dessous, une fiche sera créée.</p>
          ) : (
            hits.map((c) => (
              <button
                key={c.id}
                type="button"
                role="option"
                aria-selected={false}
                onClick={() => {
                  onPick(c);
                  setQ("");
                }}
                className="flex w-full items-center justify-between gap-3 border-b border-line px-3 py-2.5 text-left text-sm last:border-b-0 hover:bg-raised"
              >
                <span className="text-fg">{c.first_name} {c.last_name}</span>
                <span className="truncate text-[13px] text-fg-3">{c.phone ? formatPhone(c.phone) : c.email}</span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
