"use client";

import { Loader2, Save } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Card, CardHeader } from "@/components/ui/misc";
import { SERVICES, TONES } from "@/domain/messages/options";
import { api } from "@/lib/api-client";
import { useAction } from "@/lib/use-action";

export type SettingsRow = {
  agency_name: string;
  sender_name: string;
  sender_role: string;
  sender_email: string;
  sender_phone: string;
  signature: string;
  default_service: string;
  default_tone: string;
  followup_max_count: number;
  retention_months: number;
};

/** Profil d'expéditeur (utilisé dans les messages) et préférences de prospection. */
export function ProfileForm({ settings }: { settings: SettingsRow }) {
  const { busy, run } = useAction();
  const [s, setS] = useState(settings);
  const set = <K extends keyof SettingsRow>(k: K, v: SettingsRow[K]) => setS((x) => ({ ...x, [k]: v }));
  const dirty = JSON.stringify(s) !== JSON.stringify(settings);

  async function save() {
    const { retention_months: _r, ...rest } = s;
    void _r;
    await run("save", () => api("/api/settings", { method: "PATCH", body: rest }), "Paramètres enregistrés");
  }

  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <Card>
        <CardHeader title="Agence et expéditeur" description="Ces informations signent les messages générés. Rien n'est envoyé automatiquement." />
        <div className="grid gap-3 p-4 sm:grid-cols-2">
          <Field label="Nom de l'agence">
            <Input value={s.agency_name} onChange={(e) => set("agency_name", e.target.value)} maxLength={120} />
          </Field>
          <Field label="Votre nom">
            <Input value={s.sender_name} onChange={(e) => set("sender_name", e.target.value)} maxLength={120} placeholder="Prénom Nom" />
          </Field>
          <Field label="Fonction">
            <Input value={s.sender_role} onChange={(e) => set("sender_role", e.target.value)} maxLength={120} placeholder="ex. Fondateur" />
          </Field>
          <Field label="Téléphone professionnel">
            <Input value={s.sender_phone} onChange={(e) => set("sender_phone", e.target.value)} maxLength={40} />
          </Field>
          <Field label="E-mail professionnel">
            <Input type="email" value={s.sender_email} onChange={(e) => set("sender_email", e.target.value)} maxLength={200} />
          </Field>
          <div />
          <Field label="Signature" className="sm:col-span-2" hint="Ajoutée à la fin des e-mails générés.">
            <Textarea value={s.signature} onChange={(e) => set("signature", e.target.value)} maxLength={1000} rows={3} />
          </Field>
        </div>
      </Card>

      <Card>
        <CardHeader title="Prospection" />
        <div className="grid gap-3 p-4 sm:grid-cols-3">
          <Field label="Service proposé par défaut">
            <NativeSelect value={s.default_service} onChange={(e) => set("default_service", e.target.value)}>
              {SERVICES.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.label}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field label="Ton par défaut">
            <NativeSelect value={s.default_tone} onChange={(e) => set("default_tone", e.target.value)}>
              {TONES.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.label}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field label="Relances maximum par prospect" hint="Au-delà, aucune nouvelle relance ne peut être planifiée.">
            <Input type="number" min={1} max={10} value={s.followup_max_count} onChange={(e) => set("followup_max_count", Math.max(1, Math.min(10, Number(e.target.value) || 1)))} />
          </Field>
        </div>
      </Card>

      <div className="flex items-center justify-end gap-2">
        {dirty && <span className="text-xs text-warning-soft">Modifications non enregistrées</span>}
        <Button type="submit" variant="primary" disabled={!dirty || busy !== null}>
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Save />}
          Enregistrer
        </Button>
      </div>
    </form>
  );
}
