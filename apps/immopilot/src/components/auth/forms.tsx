"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Eye, EyeOff, MailCheck } from "lucide-react";
import { Button } from "../ui/button";
import { Field, Input } from "../ui/field";
import type { Result } from "@/lib/action";
import * as A from "@/lib/actions/account";

type R = Extract<Result, { ok: false }>;
const Title = ({ children, sub }: { children: React.ReactNode; sub?: React.ReactNode }) => <div className="mb-7"><h1 className="text-2xl font-semibold text-navy">{children}</h1>{sub && <p className="mt-1.5 text-ink-2">{sub}</p>}</div>;
const Alert = ({ children, ok }: { children: React.ReactNode; ok?: boolean }) => <div role={ok ? "status" : "alert"} className={`mb-5 rounded-md border px-3 py-2.5 text-sm ${ok ? "border-ok-line bg-ok-wash text-ok" : "border-bad-line bg-bad-wash text-bad"}`}>{children}</div>;
function Password({ name, label, error, hint, auto }: { name: string; label: string; error?: string; hint?: string; auto: string }) {
  const [show, setShow] = useState(false);
  return <Field label={label} htmlFor={name} error={error} hint={hint}><span className="relative block"><Input id={name} name={name} type={show ? "text" : "password"} autoComplete={auto} required aria-invalid={!!error || undefined} className="h-10 pr-10" /><button type="button" onClick={() => setShow(!show)} aria-label={show ? "Masquer le mot de passe" : "Afficher le mot de passe"} className="absolute right-0 top-0 grid size-10 place-items-center text-muted hover:text-ink max-md:size-11">{show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button></span></Field>;
}
const link = "font-medium text-brand-ink hover:underline";
function useSubmit(fn: (raw: Record<string, unknown>) => Promise<Result | void>, done?: (raw: Record<string, unknown>) => void) {
  const [err, setErr] = useState<R | null>(null); const [busy, start] = useTransition(); const [last, setLast] = useState<Record<string, unknown>>({});
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => { e.preventDefault(); const raw = Object.fromEntries(new FormData(e.currentTarget)); setLast(raw); start(async () => { const r = await fn(raw); if (r && !r.ok) setErr(r); else { setErr(null); if (r) done?.(raw); } }); };
  return { err, busy, onSubmit, last, f: err?.fields ?? {} };
}
const withNext = (p: string, next?: string) => (next ? `${p}?suite=${encodeURIComponent(next)}` : p);

const NOTICE: Record<string, string> = { "compte-supprime": "Votre compte et vos données personnelles ont été supprimés.", "mot-de-passe": "Mot de passe modifié. Connectez-vous avec le nouveau." };
const PROBLEM: Record<string, string> = { navigateur: "Connectez-vous avec votre mot de passe. Pour en choisir un nouveau, refaites la demande et ouvrez le lien dans le même navigateur.", lien: "Ce lien n’est plus valable ou a déjà servi. Connectez-vous, ou demandez-en un nouveau.", session: "Votre session a expiré. Reconnectez-vous." };

export function SignIn({ next, message, problem }: { next?: string; message?: string; problem?: string }) {
  const { err, busy, onSubmit, last, f } = useSubmit((r) => A.signIn(r, next)); const [sent, setSent] = useState(false);
  return (
    <><Title>Connexion</Title>
      {message && NOTICE[message] && <Alert ok>{NOTICE[message]}</Alert>}{problem && PROBLEM[problem] && !err && <Alert>{PROBLEM[problem]}</Alert>}
      {err && !err.fields && <Alert>{err.error}{err.confirm && <> {sent ? "Un nouvel email est parti." : <button type="button" className="font-medium underline" onClick={async () => { const r = await A.resendConfirmation(String(last.email), next); if (r.ok) setSent(true); }}>Renvoyer l’email</button>}</>}</Alert>}
      <form method="post" onSubmit={onSubmit} noValidate className="space-y-4">
        <Field label="Email" htmlFor="email" error={f.email}><Input id="email" name="email" type="email" autoComplete="username" autoFocus required className="h-10" /></Field>
        <Password name="password" label="Mot de passe" auto="current-password" error={f.password} />
        <Button type="submit" variant="primary" size="lg" className="w-full" loading={busy}>Se connecter</Button>
      </form>
      <p className="mt-4 text-center text-sm"><Link href="/mot-de-passe-oublie" className={link}>Mot de passe oublié ?</Link></p>
      <p className="mt-8 border-t pt-5 text-center text-sm text-ink-2">Première visite ? <Link href={withNext("/inscription", next)} className={link}>Créer un compte</Link></p></>
  );
}
export function SignUp({ next, email }: { next?: string; email?: string }) {
  const [sent, setSent] = useState<string | null>(null); const [again, setAgain] = useState<string | null>(null);
  const { err, busy, onSubmit, f } = useSubmit((r) => A.signUp(r, next), (r) => setSent(String(r.email).trim().toLowerCase()));
  if (sent) return <CheckMail title="Confirmez votre adresse" email={sent} note={again}><button type="button" className={link} onClick={async () => { const r = await A.resendConfirmation(sent, next); setAgain(r.ok ? "Un nouvel email est parti." : r.error); }}>Renvoyer l’email</button></CheckMail>;
  return (
    <><Title sub="Votre espace de travail est prêt dès la confirmation de votre email.">Créer un compte</Title>{err && !err.fields && <Alert>{err.error}</Alert>}
      <form method="post" onSubmit={onSubmit} noValidate className="space-y-4">
        <div className="grid grid-cols-2 gap-3"><Field label="Prénom" htmlFor="first_name" error={f.first_name}><Input id="first_name" name="first_name" autoComplete="given-name" autoFocus className="h-10" /></Field><Field label="Nom" htmlFor="last_name" error={f.last_name}><Input id="last_name" name="last_name" autoComplete="family-name" className="h-10" /></Field></div>
        <Field label="Email professionnel" htmlFor="email" error={f.email}><Input id="email" name="email" type="email" autoComplete="username" defaultValue={email} readOnly={!!email} className="h-10" /></Field>
        <Password name="password" label="Mot de passe" auto="new-password" error={f.password} hint="8 caractères au minimum." /><Password name="confirm" label="Confirmer le mot de passe" auto="new-password" error={f.confirm} />
        <Button type="submit" variant="primary" size="lg" className="w-full" loading={busy}>Créer mon compte</Button>
      </form>
      <p className="mt-8 border-t pt-5 text-center text-sm text-ink-2">Déjà inscrit ? <Link href={withNext("/connexion", next)} className={link}>Se connecter</Link></p></>
  );
}
function CheckMail({ title, email, children, note }: { title: string; email: string; children?: React.ReactNode; note?: string | null }) {
  return <div role="status"><span className="mb-5 grid size-11 place-items-center rounded-lg bg-brand-wash text-brand"><MailCheck className="size-5" /></span><h1 className="text-2xl font-semibold text-navy">{title}</h1><p className="mt-2 text-ink-2">Un email est parti vers <b className="font-medium text-ink">{email}</b>. Ouvrez-le et suivez le lien. Pensez à regarder dans les courriers indésirables.</p><p className="mt-5 text-sm text-muted">Rien reçu ? {children}</p>{note && <p className="mt-2 text-sm text-ink-2">{note}</p>}<p className="mt-8 border-t pt-5 text-sm"><Link href="/connexion" className={link}>Retour à la connexion</Link></p></div>;
}
export function Forgot() {
  const [sent, setSent] = useState<string | null>(null); const { err, busy, onSubmit, f } = useSubmit(A.requestReset, (r) => setSent(String(r.email)));
  if (sent) return <CheckMail title="Vérifiez votre messagerie" email={sent}><button type="button" className={link} onClick={() => setSent(null)}>Recommencer</button></CheckMail>;
  return <><Title sub="Indiquez l’adresse de votre compte. Vous recevrez un lien pour choisir un nouveau mot de passe.">Mot de passe oublié</Title>{err && !err.fields && <Alert>{err.error}</Alert>}<form method="post" onSubmit={onSubmit} noValidate className="space-y-4"><Field label="Email" htmlFor="email" error={f.email}><Input id="email" name="email" type="email" autoComplete="username" autoFocus className="h-10" /></Field><Button type="submit" variant="primary" size="lg" className="w-full" loading={busy}>Recevoir le lien</Button></form><p className="mt-8 border-t pt-5 text-center text-sm"><Link href="/connexion" className={link}>Retour à la connexion</Link></p></>;
}
export function NewPassword() {
  const router = useRouter(); const { err, busy, onSubmit, f } = useSubmit(A.setNewPassword, () => router.replace("/tableau-de-bord"));
  return <><Title sub="Les autres appareils connectés à votre compte seront déconnectés.">Nouveau mot de passe</Title>{err && !err.fields && <Alert>{err.error}</Alert>}<form method="post" onSubmit={onSubmit} noValidate className="space-y-4"><Password name="password" label="Nouveau mot de passe" auto="new-password" error={f.password} hint="8 caractères au minimum." /><Password name="confirm" label="Confirmer" auto="new-password" error={f.confirm} /><Button type="submit" variant="primary" size="lg" className="w-full" loading={busy}>Enregistrer</Button></form></>;
}
export function NewSpace({ first }: { first: boolean }) {
  const { err, busy, onSubmit } = useSubmit((r) => A.createOrganization(String(r.name ?? "")), () => window.location.assign("/tableau-de-bord"));
  return <><Title sub={first ? "Vous ne faites plus partie d’aucun espace. Créez le vôtre, ou demandez une invitation à votre agence." : "Chaque espace a ses propres clients, biens et collaborateurs."}>Créer un espace</Title>{err && <Alert>{err.error}</Alert>}<form method="post" onSubmit={onSubmit} className="space-y-4"><Field label="Nom de l’agence ou de l’espace" htmlFor="name"><Input id="name" name="name" autoFocus required maxLength={120} className="h-10" /></Field><Button type="submit" variant="primary" size="lg" className="w-full" loading={busy}>Créer l’espace</Button></form><p className="mt-8 border-t pt-5 text-center text-sm">{first ? <button type="button" className={link} onClick={() => void A.signOut()}>Se déconnecter</button> : <Link href="/tableau-de-bord" className={link}>Annuler</Link>}</p></>;
}
export function Accept({ token, org, role, email, me }: { token: string; org: string; role: string; email: string; me: string | null }) {
  const [err, setErr] = useState<string | null>(null); const [busy, start] = useTransition(); const next = `/invitation/${token}`;
  return (
    <><Title sub={<>Vous y travaillerez avec le rôle « {role} ».</>}>Rejoindre {org}</Title>{err && <Alert>{err}</Alert>}
      {me === email ? <Button variant="primary" size="lg" className="w-full" loading={busy} onClick={() => start(async () => { const r = await A.acceptInvitation(token); if (r && !r.ok) setErr(r.error); })}>Accepter l’invitation</Button>
        : me ? <><Alert>Cette invitation est réservée à {email}, et vous êtes connecté avec {me}.</Alert><Button className="w-full" size="lg" onClick={() => void A.signOut()}>Changer de compte</Button></>
        : <div className="space-y-3"><Button asChild variant="primary" size="lg" className="w-full"><Link href={`${withNext("/inscription", next)}&email=${encodeURIComponent(email)}`}>Créer mon compte</Link></Button><Button asChild size="lg" className="w-full"><Link href={withNext("/connexion", next)}>J’ai déjà un compte</Link></Button></div>}</>
  );
}
