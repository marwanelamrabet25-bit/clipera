"use client";
import { useActionState } from "react";
import { Check } from "lucide-react";
import { cancelAppointment, confirmAppointment, findBooking, type PublicActionState } from "@/app/reservation/actions";
import { Button } from "@/components/ui/button";
import { Field, FormError, Input } from "@/components/ui/field";

export function ConfirmForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState<PublicActionState, FormData>(confirmAppointment, { status: "idle" });
  if (state.status === "done") {
    return (
      <div role="status">
        <div className="flex items-center gap-3">
          <span className="inline-flex size-9 items-center justify-center rounded-full bg-blue-wash text-fg"><Check className="size-[18px]" /></span>
          <p className="text-base font-semibold text-fg">Rendez-vous confirmé</p>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-fg-2">Merci ! Un e-mail récapitulatif vient de t&apos;être envoyé, avec le fichier pour l&apos;ajouter à ton calendrier.</p>
        {state.address && <p className="mt-4 rounded-sm border border-line bg-raised px-3 py-2.5 text-sm text-fg">{state.address}</p>}
      </div>
    );
  }
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="token" value={token} />
      <FormError message={state.status === "error" ? state.message : null} />
      <Button type="submit" variant="primary" size="lg" loading={pending} className="w-full">Confirmer mon rendez-vous</Button>
    </form>
  );
}

export function CancelForm({ refCode, token, label }: { refCode: string; token: string; label: string }) {
  const [state, action, pending] = useActionState<PublicActionState, FormData>(cancelAppointment, { status: "idle" });
  if (state.status === "done") return <p className="text-sm text-fg-2" role="status">C&apos;est noté : ta réservation est annulée. Un e-mail de confirmation t&apos;a été envoyé.</p>;
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!window.confirm("Annuler cette réservation ?")) e.preventDefault();
      }}
      className="space-y-3"
    >
      <input type="hidden" name="ref" value={refCode} />
      <input type="hidden" name="t" value={token} />
      <FormError message={state.status === "error" ? state.message : null} />
      <Button type="submit" variant="danger" loading={pending} className="w-full">{label}</Button>
    </form>
  );
}

export function LookupForm() {
  const [state, action, pending] = useActionState<PublicActionState, FormData>(findBooking, { status: "idle" });
  return (
    <form action={action} className="space-y-4">
      <Field label="Référence" htmlFor="ref" hint="Elle commence par MWN- (dans l'e-mail reçu).">
        <Input id="ref" name="ref" required autoCapitalize="characters" placeholder="MWN-XXXXXX" />
      </Field>
      <Field label="E-mail utilisé pour la demande" htmlFor="email">
        <Input id="email" name="email" type="email" required autoComplete="email" autoCapitalize="none" />
      </Field>
      <FormError message={state.status === "error" ? state.message : null} />
      <Button type="submit" variant="primary" size="lg" loading={pending} className="w-full">Retrouver ma demande</Button>
    </form>
  );
}
