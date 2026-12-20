"use client";

import { KeyRound, Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Card, CardHeader } from "@/components/ui/misc";
import { createBrowserSupabase } from "@/lib/supabase/browser";

const MIN = 12;

/** Définir ou changer le mot de passe du compte connecté (Supabase Auth, côté client avec la session en cours). */
export function PasswordForm() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const problem = !password ? null : password.length < MIN ? `${MIN} caractères minimum.` : confirm && confirm !== password ? "Les deux saisies diffèrent." : null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (problem || password !== confirm) return;
    setBusy(true);
    try {
      const { error } = await createBrowserSupabase().auth.updateUser({ password });
      if (error) {
        const msg = /same/i.test(error.message)
          ? "Ce mot de passe est identique à l'actuel."
          : /weak|pwned|compromised/i.test(error.message)
            ? "Mot de passe refusé : trop faible ou présent dans une fuite connue."
            : /reauth/i.test(error.message)
              ? "Reconnectez-vous puis recommencez (confirmation récente requise)."
              : `Modification refusée : ${error.message}`;
        toast.error(msg);
        return;
      }
      setPassword("");
      setConfirm("");
      toast.success("Mot de passe modifié");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardHeader title="Mot de passe" description={`Au moins ${MIN} caractères. Utilisez un gestionnaire de mots de passe.`} />
      <form onSubmit={submit} className="grid gap-3 p-4 sm:max-w-md">
        <Field label="Nouveau mot de passe">
          <Input type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} maxLength={72} />
        </Field>
        <Field label="Confirmation" error={problem ?? undefined}>
          <Input type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} maxLength={72} />
        </Field>
        <div>
          <Button type="submit" variant="primary" disabled={busy || !password || !!problem || password !== confirm}>
            {busy ? <Loader2 className="size-4 animate-spin" /> : <KeyRound />}
            Enregistrer le mot de passe
          </Button>
        </div>
      </form>
    </Card>
  );
}
