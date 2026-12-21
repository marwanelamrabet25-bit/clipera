"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, Link2, Plus, RefreshCw, Unplug } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Checkbox, Field, FormError, Input, Toggle } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/cn";
import type { CalendarInfo } from "@/lib/calendar/caldav";
import {
  addIcsSubscription, configureCaldav, connectCaldav, disconnectCalendar, regenerateFeed, revokeFeed, setFeedIncludesAccepted, syncNow,
} from "@/app/admin/actions/calendars";

// ── Connexion iCloud (CalDAV) ───────────────────────────────────────────
export function ConnectAppleButton() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<{ id: string; calendars: CalendarInfo[] } | null>(null);
  const router = useRouter();
  const close = () => {
    setOpen(false);
    // Connexion créée mais calendriers pas encore choisis : la page l'affiche, à configurer.
    if (step) router.refresh();
    setStep(null);
  };
  return (
    <>
      <Button variant="primary" icon={<Plus className="size-4" />} onClick={() => setOpen(true)}>Connecter iCloud</Button>
      <Dialog
        open={open}
        onClose={close}
        title={step ? "Choisir les calendriers" : "Connecter le calendrier iCloud"}
        description={step ? "Les identifiants fonctionnent. Indique où ajouter les rendez-vous." : "Avec un mot de passe spécifique à l'app : ton mot de passe Apple n'est jamais demandé."}
        size="lg"
      >
        {step ? (
          <CaldavConfigForm id={step.id} calendars={step.calendars} initial={{ targetUrl: null, busyUrls: [], pushEnabled: true, busyEnabled: true }} onDone={close} />
        ) : (
          <CaldavCredentialsForm onConnected={setStep} />
        )}
      </Dialog>
    </>
  );
}

function CaldavCredentialsForm({ onConnected }: { onConnected: (v: { id: string; calendars: CalendarInfo[] }) => void }) {
  const [v, setV] = useState({ username: "", password: "", serverUrl: "" });
  const [other, setOther] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      className="space-y-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        start(async () => {
          const r = await connectCaldav({ ...v, serverUrl: other ? v.serverUrl : "" });
          if (r.ok && r.data) {
            setV((s) => ({ ...s, password: "" }));
            onConnected(r.data);
          } else if (!r.ok) {
            setErrors(r.fieldErrors ?? {});
            setError(r.error);
          }
        });
      }}
    >
      <ol className="space-y-2 rounded-md border border-line bg-raised p-4 text-[13px] leading-relaxed text-fg-2">
        <li><span className="tnum mr-2 text-fg-3">1</span>Sur <span className="text-fg">account.apple.com</span>, ouvre <span className="text-fg">Connexion et sécurité</span> puis <span className="text-fg">Mots de passe pour app</span>.</li>
        <li><span className="tnum mr-2 text-fg-3">2</span>Crée un mot de passe nommé « MWN BARBER » et copie-le (format xxxx-xxxx-xxxx-xxxx).</li>
        <li><span className="tnum mr-2 text-fg-3">3</span>Colle-le ci-dessous avec l&apos;adresse de ton identifiant Apple. Tu pourras le révoquer à tout moment chez Apple.</li>
      </ol>
      <Field label="Identifiant Apple" htmlFor="c-user" error={errors.username}>
        <Input id="c-user" type="email" inputMode="email" autoComplete="username" value={v.username} onChange={(e) => setV({ ...v, username: e.target.value })} />
      </Field>
      <Field label="Mot de passe spécifique à l'app" htmlFor="c-pass" hint="Chiffré avant d'être enregistré, jamais réaffiché." error={errors.password}>
        <Input id="c-pass" type="password" autoComplete="off" spellCheck={false} placeholder="xxxx-xxxx-xxxx-xxxx" value={v.password} onChange={(e) => setV({ ...v, password: e.target.value })} />
      </Field>
      <Checkbox label="Autre serveur CalDAV (pas iCloud)" checked={other} onChange={(e) => setOther(e.target.checked)} />
      {other && (
        <Field label="Adresse du serveur" htmlFor="c-url" error={errors.serverUrl}>
          <Input id="c-url" type="url" inputMode="url" placeholder="https://" value={v.serverUrl} onChange={(e) => setV({ ...v, serverUrl: e.target.value })} />
        </Field>
      )}
      <FormError message={error} />
      <div className="flex justify-end">
        <Button type="submit" variant="primary" loading={pending}>Tester et connecter</Button>
      </div>
    </form>
  );
}

export function CaldavConfigForm({ id, calendars, initial, onDone }: {
  id: string;
  calendars: CalendarInfo[];
  initial: { targetUrl: string | null; busyUrls: string[]; pushEnabled: boolean; busyEnabled: boolean };
  onDone?: () => void;
}) {
  const [v, setV] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const toast = useToast();
  const toggleBusy = (url: string, on: boolean) =>
    setV((s) => ({ ...s, busyUrls: on ? [...new Set([...s.busyUrls, url])] : s.busyUrls.filter((u) => u !== url) }));
  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        start(async () => {
          const r = await configureCaldav(id, v);
          if (r.ok) {
            toast.success(r.message ?? "Enregistré");
            onDone?.();
          } else setError(r.error);
        });
      }}
    >
      <div className="space-y-3">
        <Toggle
          label="Ajouter les rendez-vous à mon agenda"
          description="Rendez-vous confirmés uniquement. Modifiés ou annulés ici, ils le sont aussi là-bas."
          checked={v.pushEnabled}
          onChange={(e) => setV({ ...v, pushEnabled: e.target.checked })}
        />
        {v.pushEnabled && (
          <fieldset className="grid gap-1.5" aria-label="Calendrier où ajouter les rendez-vous">
            {calendars.map((c) => (
              <label key={c.url} className={cn("flex cursor-pointer items-center gap-3 rounded-sm border px-3 py-2.5 text-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-fg/60", v.targetUrl === c.url ? "border-fg-2 bg-raised text-fg" : "border-line text-fg-2 hover:border-line-strong")}>
                <input type="radio" name="target" className="sr-only" checked={v.targetUrl === c.url} onChange={() => setV({ ...v, targetUrl: c.url })} />
                <span className="size-2.5 shrink-0 rounded-full border border-line-strong" style={c.color ? { background: c.color.slice(0, 7) } : undefined} aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate">{c.name}</span>
                {v.targetUrl === c.url && <Check className="size-4 text-fg" aria-hidden="true" />}
              </label>
            ))}
            <p className="text-[13px] text-fg-3">Conseil : crée chez Apple un calendrier dédié « MWN BARBER » pour les garder à part.</p>
          </fieldset>
        )}
      </div>

      <div className="space-y-3 border-t border-line pt-4">
        <Toggle
          label="Bloquer mes créneaux occupés"
          description="Seules les heures de début et de fin sont lues : aucun titre, lieu ni note n'est importé ni montré."
          checked={v.busyEnabled}
          onChange={(e) => setV({ ...v, busyEnabled: e.target.checked })}
        />
        {v.busyEnabled && (
          <div className="grid gap-2 sm:grid-cols-2">
            {calendars.map((c) => (
              <Checkbox key={c.url} label={c.name} checked={v.busyUrls.includes(c.url)} onChange={(e) => toggleBusy(c.url, e.target.checked)} />
            ))}
          </div>
        )}
      </div>
      <FormError message={error} />
      <div className="flex justify-end">
        <Button type="submit" variant="primary" loading={pending}>Enregistrer et synchroniser</Button>
      </div>
    </form>
  );
}

// ── Actions communes ────────────────────────────────────────────────────
export function SyncNowButton({ id }: { id: string }) {
  const [pending, start] = useTransition();
  const toast = useToast();
  return (
    <Button
      size="sm"
      icon={<RefreshCw className={cn("size-3.5", pending && "animate-spin")} />}
      disabled={pending}
      onClick={() => start(async () => {
        const r = await syncNow(id);
        if (r.ok) toast.success(r.message ?? "Synchronisé");
        else toast.error(r.error);
      })}
    >
      Synchroniser
    </Button>
  );
}

export function DisconnectButton({ id, name, canRemoveEvents }: { id: string; name: string; canRemoveEvents: boolean }) {
  const [open, setOpen] = useState(false);
  const [remove, setRemove] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const toast = useToast();
  return (
    <>
      <Button size="sm" variant="ghost" icon={<Unplug className="size-3.5" />} onClick={() => setOpen(true)}>Déconnecter</Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={`Déconnecter « ${name} » ?`}
        description="Ses périodes occupées ne bloqueront plus de créneaux. Les identifiants enregistrés sont supprimés."
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>Annuler</Button>
            <Button
              variant="danger"
              loading={pending}
              onClick={() => start(async () => {
                setError(null);
                const r = await disconnectCalendar(id, remove);
                if (r.ok) { toast.success(r.message ?? "Déconnecté"); setOpen(false); }
                else setError(r.error);
              })}
            >
              Déconnecter
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {canRemoveEvents && (
            <Checkbox label="Retirer aussi de mon agenda les rendez-vous ajoutés par MWN BARBER" checked={remove} onChange={(e) => setRemove(e.target.checked)} />
          )}
          <FormError message={error} />
        </div>
      </Dialog>
    </>
  );
}

// ── Abonnement ICS (lecture seule) ──────────────────────────────────────
export function AddIcsButton() {
  const [open, setOpen] = useState(false);
  const [v, setV] = useState({ label: "", url: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const toast = useToast();
  return (
    <>
      <Button size="sm" icon={<Link2 className="size-3.5" />} onClick={() => setOpen(true)}>Ajouter un lien ICS</Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Importer un calendrier par lien" description="Lecture seule : ses événements bloquent les créneaux correspondants, sans aucun détail conservé.">
        <form
          className="space-y-4"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            setError(null);
            start(async () => {
              const r = await addIcsSubscription(v);
              if (r.ok) { toast.success(r.message ?? "Ajouté"); setOpen(false); setV({ label: "", url: "" }); }
              else { setErrors(r.fieldErrors ?? {}); setError(r.error); }
            });
          }}
        >
          <Field label="Nom" htmlFor="i-label" optional>
            <Input id="i-label" value={v.label} onChange={(e) => setV({ ...v, label: e.target.value })} maxLength={80} placeholder="Agenda perso" />
          </Field>
          <Field label="Adresse du calendrier" htmlFor="i-url" hint="Commence par webcal:// ou https://" error={errors.url}>
            <Input id="i-url" type="url" inputMode="url" spellCheck={false} value={v.url} onChange={(e) => setV({ ...v, url: e.target.value })} />
          </Field>
          <p className="rounded-md border border-line bg-raised p-3 text-[13px] leading-relaxed text-fg-3">
            Pour iCloud, la connexion par mot de passe d&apos;app est préférable : un calendrier « public » iCloud est lisible par toute personne qui a son lien.
            Le lien est chiffré ici et n&apos;est jamais réaffiché.
          </p>
          <FormError message={error} />
          <div className="flex justify-end">
            <Button type="submit" variant="primary" loading={pending}>Tester et ajouter</Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}

// ── Lien d'abonnement privé (export) ────────────────────────────────────
export function FeedPanel({ url, includeAccepted }: { url: string | null; includeAccepted: boolean }) {
  const [current, setCurrent] = useState(url);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();
  const toast = useToast();
  const webcal = current?.replace(/^https?:\/\//, "webcal://");

  const regenerate = () => {
    if (current && !window.confirm("Créer un nouveau lien ? L'ancien cessera immédiatement de fonctionner sur les appareils abonnés.")) return;
    start(async () => {
      const r = await regenerateFeed();
      if (r.ok && r.data) { setCurrent(r.data.url); toast.success(r.message ?? "Lien créé"); }
      else if (!r.ok) toast.error(r.error);
    });
  };
  const revoke = () => {
    if (!window.confirm("Désactiver le lien ? Les appareils abonnés ne recevront plus les rendez-vous.")) return;
    start(async () => {
      const r = await revokeFeed();
      if (r.ok) { setCurrent(null); toast.success(r.message ?? "Lien désactivé"); }
      else toast.error(r.error);
    });
  };

  return (
    <div className="space-y-4">
      {current ? (
        <>
          <div className="flex min-w-0 items-stretch gap-2">
            <Input readOnly value={current} aria-label="Lien d'abonnement" className="min-w-0 flex-1 font-mono text-[12px]" onFocus={(e) => e.currentTarget.select()} />
            <Button
              icon={copied ? <Check className="size-4" /> : <Copy className="size-4" />}
              className="h-11 shrink-0"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(current);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                } catch {
                  toast.error("Copie impossible : sélectionne le lien et copie-le.");
                }
              }}
            >
              {copied ? "Copié" : "Copier"}
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href={webcal} className="inline-flex h-8 items-center gap-2 rounded-sm bg-fg px-3 text-[13px] font-medium text-on-light hover:bg-white">
              S&apos;abonner sur cet appareil
            </a>
            <Button size="sm" onClick={regenerate} loading={pending}>Nouveau lien</Button>
            <Button size="sm" variant="ghost" onClick={revoke} disabled={pending}>Désactiver</Button>
          </div>
          <p className="text-[13px] leading-relaxed text-fg-3">
            Ce lien donne accès à tes rendez-vous (nom et téléphone des clients) : ne le partage pas. Apple Calendrier l&apos;actualise de lui-même, en général toutes les heures ou moins souvent selon l&apos;appareil.
          </p>
        </>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-fg-3">Aucun lien actif.</p>
          <Button variant="primary" size="sm" onClick={regenerate} loading={pending}>Créer le lien</Button>
        </div>
      )}
      <IncludeAcceptedToggle initial={includeAccepted} />
    </div>
  );
}

function IncludeAcceptedToggle({ initial }: { initial: boolean }) {
  const [on, setOn] = useState(initial);
  const [pending, start] = useTransition();
  const toast = useToast();
  return (
    <Toggle
      label="Inclure les demandes acceptées, en attente du client"
      description="Affichées comme provisoires. Désactivé : seuls les rendez-vous confirmés apparaissent."
      checked={on}
      disabled={pending}
      onChange={(e) => {
        const next = e.target.checked;
        setOn(next);
        start(async () => {
          const r = await setFeedIncludesAccepted(next);
          if (r.ok) toast.success(r.message ?? "Enregistré");
          else { setOn(!next); toast.error(r.error); }
        });
      }}
    />
  );
}
