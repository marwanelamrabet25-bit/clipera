"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight } from "lucide-react";
import { sendContact, type ContactState } from "@/app/(site)/contact/actions";
import { care, offers } from "@/config/offers";
import { contact } from "@/config/site";
import { budgetChoices, MESSAGE_MAX, readValues, serviceOptions, validate, type ContactErrors, type Field } from "@/lib/contact-schema";
import { cn } from "@/lib/cn";
import { trackEvent } from "@/lib/google-tag";
import {
  BotTraps,
  buildMailto,
  CharCount,
  ConsentField,
  DeliveryAlert,
  FieldShell,
  inputCls,
  isAlertStatus,
  SelectShell,
  SubmitRow,
  SuccessPanel,
} from "@/components/forms/form-ui";

const initial: ContactState = { status: "idle" };

/** ?offre=site|social|pack|care (liens des cartes tarifaires) → option présélectionnée. */
function offerFromQuery() {
  const id = new URLSearchParams(window.location.search).get("offre");
  if (id === "care") return care.formValue;
  return offers.find((o) => o.id === id)?.formValue;
}

export function ContactForm() {
  const [state, action, pending] = useActionState(sendContact, initial);
  const [clientErrors, setClientErrors] = useState<ContactErrors>({});
  const [messageLength, setMessageLength] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);
  const startedRef = useRef<HTMLInputElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (startedRef.current) startedRef.current.value = String(Date.now());
    const preset = offerFromQuery();
    if (preset) {
      const radio = formRef.current?.querySelector<HTMLInputElement>(`input[name="service"][value="${CSS.escape(preset)}"]`);
      if (radio) radio.checked = true;
    }
  }, []);

  useEffect(() => {
    if (state.status === "idle") return;
    // Demande réellement envoyée : seul cas compté comme un contact.
    if (state.status === "sent") trackEvent("generate_lead", { formulaire: "contact" });
    if (state.status === "invalid" && state.errors) {
      const first = Object.keys(state.errors)[0];
      formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
    } else {
      statusRef.current?.focus();
    }
  }, [state]);

  const errors: ContactErrors = { ...(state.status === "invalid" ? state.errors : {}), ...clientErrors };
  const v = state.values ?? {};

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    const fd = new FormData(e.currentTarget);
    const errs = validate(readValues((k: Field) => fd.get(k)));
    setClientErrors(errs);
    if (Object.keys(errs).length) {
      e.preventDefault();
      e.currentTarget.querySelector<HTMLElement>(`[name="${Object.keys(errs)[0]}"]`)?.focus();
    }
  };

  const clearError = (k: Field) => {
    if (clientErrors[k])
      setClientErrors((prev) => {
        const next = { ...prev };
        delete next[k];
        return next;
      });
  };

  const required: Field[] = ["firstName", "lastName", "email", "service", "message", "consent"];
  const a11y = (k: Field) => ({
    "aria-required": required.includes(k) ? true : undefined,
    "aria-invalid": errors[k] ? true : undefined,
    "aria-describedby": errors[k] ? `${k}-error` : undefined,
    onInput: () => clearError(k),
  });

  if (state.status === "sent") {
    return (
      <SuccessPanel ref={statusRef} title="Merci, votre message est bien parti.">
        <p>
          Nous l’avons bien reçu et revenons vers vous pour échanger sur votre projet. Vous pouvez aussi appeler le{" "}
          <a href={`tel:${contact.phoneE164}`} className="link-inline whitespace-nowrap">
            {contact.phoneDisplay}
          </a>
          .
        </p>
        <Link href="/maquette-gratuite" className="mt-8 inline-flex items-center gap-2 font-semibold text-paper hover:text-glow">
          Découvrir la maquette gratuite <ArrowRight className="size-4" aria-hidden />
        </Link>
      </SuccessPanel>
    );
  }

  const mailto = buildMailto(`Demande de contact — ${v.service ?? ""}`, [
    `Nom : ${v.firstName ?? ""} ${v.lastName ?? ""}`,
    `Entreprise : ${v.company || "—"}`,
    `Email : ${v.email ?? ""}`,
    `Téléphone : ${v.phone || "—"}`,
    `Prestation souhaitée : ${v.service ?? ""}`,
    `Budget : ${v.budget || "Non renseigné"}`,
    "",
    v.message ?? "",
  ]);

  return (
    <form ref={formRef} action={action} onSubmit={onSubmit} noValidate className="relative" aria-describedby="form-note">
      {isAlertStatus(state.status) && <DeliveryAlert ref={statusRef} status={state.status} mailto={mailto} />}
      <BotTraps ref={startedRef} />

      <div className="grid gap-x-5 gap-y-7 sm:grid-cols-2">
        <FieldShell id="firstName" label="Prénom" error={errors.firstName}>
          <input id="firstName" name="firstName" autoComplete="given-name" defaultValue={v.firstName} maxLength={80} className={inputCls} {...a11y("firstName")} />
        </FieldShell>
        <FieldShell id="lastName" label="Nom" error={errors.lastName}>
          <input id="lastName" name="lastName" autoComplete="family-name" defaultValue={v.lastName} maxLength={80} className={inputCls} {...a11y("lastName")} />
        </FieldShell>
        <FieldShell id="company" label="Entreprise" optional error={errors.company} className="sm:col-span-2">
          <input id="company" name="company" autoComplete="organization" defaultValue={v.company} maxLength={120} placeholder="Votre entreprise ou activité" className={inputCls} {...a11y("company")} />
        </FieldShell>
        <FieldShell id="email" label="Email" error={errors.email}>
          <input id="email" name="email" type="email" inputMode="email" autoComplete="email" defaultValue={v.email} maxLength={160} className={inputCls} {...a11y("email")} />
        </FieldShell>
        <FieldShell id="phone" label="Téléphone" optional error={errors.phone}>
          <input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" defaultValue={v.phone} maxLength={30} className={inputCls} {...a11y("phone")} />
        </FieldShell>

        <fieldset
          role="radiogroup"
          aria-required
          aria-invalid={errors.service ? true : undefined}
          aria-describedby={errors.service ? "service-error" : undefined}
          className="sm:col-span-2"
        >
          <legend className="mb-3 text-[0.9rem] font-medium text-paper">
            Votre demande concerne
            <span className="text-electric" aria-hidden>
              {" "}
              *
            </span>
          </legend>
          <div className="grid gap-2 sm:flex sm:flex-wrap">
            {serviceOptions.map((opt) => (
              <label key={opt} className="relative">
                <input
                  type="radio"
                  name="service"
                  value={opt}
                  defaultChecked={v.service === opt}
                  onChange={() => clearError("service")}
                  className="peer absolute inset-0 cursor-pointer opacity-0"
                />
                <span className="flex h-11 cursor-pointer items-center rounded-[3px] border border-field px-4 text-[0.95rem] text-paper transition-colors peer-checked:border-electric peer-checked:bg-electric peer-checked:font-semibold peer-checked:text-ink peer-hover:border-paper peer-checked:peer-hover:border-electric peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-glow">
                  {opt}
                </span>
              </label>
            ))}
          </div>
          {errors.service && (
            <p id="service-error" className="mt-2 text-sm text-error">
              {errors.service}
            </p>
          )}
        </fieldset>

        <FieldShell id="budget" label="Budget envisagé" optional error={errors.budget} className="sm:col-span-2">
          <SelectShell>
            {/* `key` : après un envoi refusé, React réinitialise le formulaire et oublierait le choix de cette liste. */}
            <select key={v.budget ?? ""} id="budget" name="budget" defaultValue={v.budget ?? ""} className={cn(inputCls, "appearance-none pr-10")} {...a11y("budget")}>
              <option value="">Sélectionner une tranche</option>
              {budgetChoices.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </SelectShell>
        </FieldShell>

        <FieldShell
          id="message"
          label="Votre projet"
          error={errors.message}
          className="sm:col-span-2"
          hint={<CharCount value={messageLength} max={MESSAGE_MAX} />}
        >
          <textarea
            id="message"
            name="message"
            rows={6}
            defaultValue={v.message}
            placeholder="Votre activité, ce que vous souhaitez créer ou améliorer, vos questions…"
            className={cn(inputCls, "min-h-40 resize-y leading-relaxed")}
            {...a11y("message")}
            onInput={(e) => {
              setMessageLength(e.currentTarget.value.length);
              clearError("message");
            }}
          />
        </FieldShell>

        <ConsentField
          error={errors.consent}
          defaultChecked={v.consent === "on"}
          text="J’accepte que les informations saisies soient utilisées par WEBPRO&nbsp;AGENCY pour répondre à ma demande et, le cas échéant, établir une proposition. Elles ne sont ni cédées ni utilisées à d’autres fins."
        />
      </div>

      <SubmitRow pending={pending} label="Envoyer ma demande" />
    </form>
  );
}
