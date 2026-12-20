"use client";
import { Loader2, Mail } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { createBrowserSupabase } from "@/lib/supabase/browser";

export function LoginForm({ next, accessDenied, linkError }: { next: string; accessDenied: boolean; linkError: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"password" | "link">("password");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(
    accessDenied ? "Ce compte n'est pas autorisé à accéder à cet espace." : linkError ? "Lien de connexion invalide ou expiré." : null,
  );
  const [sent, setSent] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setPending(true);
    const supabase = createBrowserSupabase();
    try {
      if (accessDenied) await supabase.auth.signOut();
      if (mode === "password") {
        const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (err) {
          setError(err.status === 429 ? "Trop de tentatives. Réessayez dans quelques minutes." : "Identifiants incorrects.");
          return;
        }
        router.replace(next);
        router.refresh();
      } else {
        // shouldCreateUser: false — aucun compte n'est jamais créé depuis cette page.
        const { error: err } = await supabase.auth.signInWithOtp({
          email: email.trim(),
          options: { shouldCreateUser: false, emailRedirectTo: `${window.location.origin}/auth/callback?suite=${encodeURIComponent(next)}` },
        });
        // Réponse identique que le compte existe ou non (pas d'énumération des comptes).
        if (err && err.status === 429) {
          setError("Trop de demandes. Réessayez dans quelques minutes.");
          return;
        }
        setSent(true);
      }
    } finally {
      setPending(false);
    }
  }

  if (sent) {
    return (
      <div className="rounded-xl border border-line bg-surface p-4 text-[13px] text-muted">
        <p className="font-medium text-fg">Vérifiez votre messagerie</p>
        <p className="mt-1">Si ce compte est autorisé, un lien de connexion vient d&apos;être envoyé à {email}.</p>
        <Button variant="link" className="mt-3" onClick={() => setSent(false)}>
          Revenir
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="grid gap-4" noValidate>
      <Field label="Adresse e-mail">
        <Input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
      </Field>
      {mode === "password" ? (
        <Field label="Mot de passe">
          <Input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
      ) : null}
      {error ? (
        <p role="alert" className="rounded-md border border-danger/30 bg-danger-wash px-3 py-2 text-[13px] text-danger-soft">
          {error}
        </p>
      ) : null}
      <Button type="submit" variant="primary" size="lg" disabled={pending || !email || (mode === "password" && !password)}>
        {pending ? <Loader2 className="animate-spin" /> : mode === "link" ? <Mail /> : null}
        {mode === "password" ? "Se connecter" : "Recevoir un lien de connexion"}
      </Button>
      <button type="button" className="text-left text-xs text-subtle hover:text-muted" onClick={() => setMode(mode === "password" ? "link" : "password")}>
        {mode === "password" ? "Se connecter avec un lien par e-mail" : "Se connecter avec un mot de passe"}
      </button>
    </form>
  );
}
