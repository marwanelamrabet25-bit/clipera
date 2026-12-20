"use client";

import {
  CalendarCheck,
  Check,
  Compass,
  Copy,
  FileSearch,
  Camera,
  BriefcaseBusiness,
  Loader2,
  Mail,
  MessageSquareText,
  Phone,
  RefreshCw,
  Repeat2,
  Save,
  Send,
  Sparkles,
  Target,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { InteractionDialog, type InteractionDefaults } from "@/components/crm/crm-dialogs";
import type { StatusOption } from "@/components/companies/use-crm-meta";
import { Button } from "@/components/ui/button";
import { Field, Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Badge, Card, CardHeader, EmptyState, Skeleton } from "@/components/ui/misc";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/overlays";
import { ANALYSIS_LABEL, MESSAGE_STATUS, parseAnalysis, type AnalysisResult, type FicheData } from "@/domain/companies/fiche";
import { CHANNELS, label, LENGTHS, OBJECTIVES, SERVICES, TONES, type Channel, type MessageRequest } from "@/domain/messages/options";
import { api } from "@/lib/api-client";
import { cn, formatDateTime } from "@/lib/utils";
import { AnalysisView } from "./analysis-view";

type AnalysisKind = "analysis" | "needs" | "angle" | "meeting_prep" | "summary";
type Active = { type: "analysis"; kind: AnalysisKind } | { type: "message"; channel: Channel; purpose: "first_contact" | "follow_up" };

const ACTIONS: { id: string; label: string; hint: string; icon: React.ReactNode; active: Active }[] = [
  { id: "analysis", label: "Analyser l'entreprise", hint: "Synthèse sourcée", icon: <FileSearch />, active: { type: "analysis", kind: "analysis" } },
  { id: "needs", label: "Identifier les besoins", hint: "Besoins probables", icon: <Target />, active: { type: "analysis", kind: "needs" } },
  { id: "angle", label: "Angle d'approche", hint: "Accroche et argument", icon: <Compass />, active: { type: "analysis", kind: "angle" } },
  { id: "email", label: "Rédiger un e-mail", hint: "Premier contact", icon: <Mail />, active: { type: "message", channel: "email", purpose: "first_contact" } },
  { id: "instagram", label: "Message Instagram", hint: "Message privé court", icon: <Camera />, active: { type: "message", channel: "instagram", purpose: "first_contact" } },
  { id: "linkedin", label: "Message LinkedIn", hint: "Invitation / message", icon: <BriefcaseBusiness />, active: { type: "message", channel: "linkedin", purpose: "first_contact" } },
  { id: "phone", label: "Script d'appel", hint: "Avec objections", icon: <Phone />, active: { type: "message", channel: "phone", purpose: "first_contact" } },
  { id: "follow_up", label: "Message de relance", hint: "Après un premier contact", icon: <Repeat2 />, active: { type: "message", channel: "email", purpose: "follow_up" } },
  { id: "summary", label: "Résumer un échange", hint: "Collez l'échange", icon: <MessageSquareText />, active: { type: "analysis", kind: "summary" } },
  { id: "meeting_prep", label: "Préparer un rendez-vous", hint: "Points clés, questions", icon: <CalendarCheck />, active: { type: "analysis", kind: "meeting_prep" } },
];

const CHANNEL_TO_INTERACTION: Record<string, InteractionDefaults["type"]> = { email: "email", phone: "call", instagram: "instagram", facebook: "facebook", linkedin: "linkedin" };

type MessageRow = FicheData["messages"][number];
type GenResult = { message: MessageRow; factsUsed: string[]; hypotheses: string[]; warnings: string[] };

/** Assistant « WEB LEADS AI » pour une entreprise : analyses (faits / hypothèses) et messages, jamais envoyés automatiquement. */
export function AiPanel({
  companyId,
  prospectId,
  doNotContact,
  aiConfigured,
  analyses,
  messages,
  defaults,
  statuses,
}: {
  companyId: string;
  prospectId: string | null;
  doNotContact: boolean;
  aiConfigured: boolean;
  analyses: FicheData["analyses"];
  messages: FicheData["messages"];
  defaults: { service?: string | null; tone?: string | null };
  statuses: StatusOption[];
}) {
  const [active, setActive] = useState<Active | null>(null);
  const [openMessage, setOpenMessage] = useState<GenResult | null>(null);
  const [shownAnalysis, setShownAnalysis] = useState<{ result: AnalysisResult; model: string | null; createdAt: string } | null>(null);

  function choose(a: Active) {
    setActive(a);
    setOpenMessage(null);
    setShownAnalysis(null);
  }

  return (
    <div className="grid gap-4">
      {!aiConfigured && (
        <div className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning-wash px-3 py-2.5 text-[13px] text-warning-soft">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          <p>
            IA non configurée : les analyses sont indisponibles et les messages utilisent les modèles rédigés par secteur (sans IA). Pour activer l&apos;IA, ajoutez la variable{" "}
            <code className="font-mono text-xs">ANTHROPIC_API_KEY</code> côté serveur —{" "}
            <Link href="/settings?onglet=integrations" className="underline underline-offset-2">
              voir Paramètres › Intégrations
            </Link>
            .
          </p>
        </div>
      )}
      {doNotContact && (
        <div className="flex items-start gap-2 rounded-lg border border-danger/30 bg-danger-wash px-3 py-2.5 text-[13px] text-danger-soft">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          <p>Entreprise marquée « Ne plus contacter » ou opposée à la prospection : la rédaction de messages est désactivée. Les analyses restent possibles.</p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {ACTIONS.map((a) => {
          const isMessage = a.active.type === "message";
          const disabled = (isMessage && doNotContact) || (!isMessage && !aiConfigured);
          const selected = active && JSON.stringify(active) === JSON.stringify(a.active);
          return (
            <button
              key={a.id}
              type="button"
              disabled={disabled}
              onClick={() => choose(a.active)}
              title={disabled ? (isMessage ? "Contact opposé à la prospection" : "Nécessite une clé d'IA") : undefined}
              className={cn(
                "flex flex-col items-start gap-1 rounded-lg border px-3 py-2.5 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-45 [&_svg]:size-4",
                selected ? "border-primary-line bg-primary-wash" : "border-line bg-surface hover:border-line-strong hover:bg-hover",
              )}
            >
              <span className={cn(selected ? "text-primary-soft" : "text-muted")}>{a.icon}</span>
              <span className="text-[13px] font-medium text-fg">{a.label}</span>
              <span className="text-[11px] text-subtle">{a.hint}</span>
            </button>
          );
        })}
      </div>

      {active?.type === "analysis" && !shownAnalysis && <AnalysisRunner key={active.kind} kind={active.kind} companyId={companyId} />}
      {shownAnalysis && (
        <Card>
          <CardHeader title="Analyse enregistrée" actions={<Button size="sm" variant="ghost" onClick={() => setShownAnalysis(null)}>Fermer</Button>} />
          <div className="p-4">
            <AnalysisView result={shownAnalysis.result} meta={{ model: shownAnalysis.model, createdAt: shownAnalysis.createdAt }} />
          </div>
        </Card>
      )}
      {(active?.type === "message" || openMessage) && !doNotContact && (
        <MessageComposer
          key={openMessage?.message.id ?? (active?.type === "message" ? `${active.channel}-${active.purpose}` : "m")}
          companyId={companyId}
          prospectId={prospectId}
          aiConfigured={aiConfigured}
          initial={openMessage}
          preset={active?.type === "message" ? active : null}
          defaults={defaults}
          statuses={statuses}
        />
      )}

      <History
        analyses={analyses}
        messages={messages}
        onOpenAnalysis={(a) => {
          const r = parseAnalysis(a.output);
          if (!r) return toast.error("Analyse illisible.");
          setActive(null);
          setOpenMessage(null);
          setShownAnalysis({ result: r, model: a.model, createdAt: a.created_at });
        }}
        onOpenMessage={(m) => {
          setActive(null);
          setShownAnalysis(null);
          setOpenMessage({ message: m, factsUsed: [], hypotheses: [], warnings: [] });
        }}
        doNotContact={doNotContact}
      />
    </div>
  );
}

function AnalysisRunner({ kind, companyId }: { kind: AnalysisKind; companyId: string }) {
  const router = useRouter();
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ output: AnalysisResult; model: string; createdAt: string } | null>(null);

  async function launch() {
    if (kind === "summary" && !input.trim()) return toast.error("Collez le contenu de l'échange à résumer.");
    setBusy(true);
    try {
      const r = await api<{ output: AnalysisResult; model: string; createdAt: string }>("/api/ai/analyze", { body: { companyId, kind, input: input.trim() || undefined } });
      setResult(r);
      router.refresh();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardHeader
        title={ANALYSIS_LABEL[kind]}
        description="L'IA ne s'appuie que sur les données de la fiche et distingue faits et hypothèses."
        actions={
          <Button size="sm" variant={result ? "ghost" : "primary"} onClick={launch} disabled={busy}>
            {busy ? <Loader2 className="size-4 animate-spin" /> : result ? <RefreshCw /> : <Sparkles />}
            {result ? "Relancer" : "Lancer"}
          </Button>
        }
      />
      <div className="grid gap-4 p-4">
        {(kind === "summary" || kind === "meeting_prep") && (
          <Field label={kind === "summary" ? "Échange à résumer" : "Contexte du rendez-vous (facultatif)"} hint={kind === "summary" ? "E-mail, notes d'appel… Ne collez pas de données sensibles." : "Date, interlocuteur, objectif…"}>
            <Textarea value={input} onChange={(e) => setInput(e.target.value)} rows={kind === "summary" ? 6 : 3} maxLength={6000} />
          </Field>
        )}
        {busy && (
          <div className="grid gap-2">
            <p className="text-xs text-subtle">Analyse en cours (jusqu&apos;à une minute)…</p>
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
          </div>
        )}
        {!busy && result && <AnalysisView result={result.output} meta={{ model: result.model, createdAt: result.createdAt }} />}
        {!busy && !result && kind !== "summary" && <p className="text-xs text-subtle">Cliquez sur « Lancer » pour générer l&apos;analyse. Le résultat est enregistré dans l&apos;historique.</p>}
      </div>
    </Card>
  );
}

function MessageComposer({
  companyId,
  prospectId,
  aiConfigured,
  initial,
  preset,
  defaults,
  statuses,
}: {
  companyId: string;
  prospectId: string | null;
  aiConfigured: boolean;
  initial: GenResult | null;
  preset: { channel: Channel; purpose: "first_contact" | "follow_up" } | null;
  defaults: { service?: string | null; tone?: string | null };
  statuses: StatusOption[];
}) {
  const router = useRouter();
  const pick = <T extends string>(list: readonly { id: string }[], v: string | null | undefined, fallback: T) => (list.some((x) => x.id === v) ? (v as T) : fallback);
  const [req, setReq] = useState<MessageRequest>(() => ({
    channel: (initial?.message.channel as Channel) ?? preset?.channel ?? "email",
    service: pick(SERVICES, initial?.message.service ?? defaults.service, "site_vitrine"),
    tone: pick(TONES, initial?.message.tone ?? defaults.tone, "professionnel"),
    length: pick(LENGTHS, initial?.message.length, "moyen"),
    objective: pick(OBJECTIVES, initial?.message.objective, "rendez_vous"),
    purpose: (initial?.message.purpose as MessageRequest["purpose"]) ?? preset?.purpose ?? "first_contact",
    instructions: "",
  }));
  const [engine, setEngine] = useState<"auto" | "ai" | "template">(aiConfigured ? "auto" : "template");
  const [result, setResult] = useState<GenResult | null>(initial);
  const [subject, setSubject] = useState(initial?.message.subject ?? "");
  const [body, setBody] = useState(initial?.message.body ?? "");
  const [busy, setBusy] = useState<string | null>(null);
  const [sentOpen, setSentOpen] = useState(false);
  const [sentDefaults, setSentDefaults] = useState<InteractionDefaults | undefined>();
  const [pid, setPid] = useState<string | null>(prospectId);

  const set = <K extends keyof MessageRequest>(k: K, v: MessageRequest[K]) => setReq((r) => ({ ...r, [k]: v }));
  const dirty = result && (body !== result.message.body || (subject || null) !== (result.message.subject || null));

  async function generate(regenerate = false) {
    setBusy("gen");
    try {
      const r = await api<GenResult>("/api/ai/message", { body: { companyId, request: { ...req, instructions: req.instructions?.trim() || undefined }, engine, parentId: regenerate ? result?.message.id : undefined } });
      setResult(r);
      setSubject(r.message.subject ?? "");
      setBody(r.message.body);
      router.refresh();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function save(status?: "saved") {
    if (!result) return null;
    setBusy("save");
    try {
      const r = await api<{ message: MessageRow }>(`/api/ai/messages/${result.message.id}`, { method: "PATCH", body: { subject: req.channel === "email" ? subject : null, body, ...(status ? { status } : {}) } });
      setResult({ ...result, message: r.message });
      router.refresh();
      return r.message;
    } catch (e) {
      toast.error((e as Error).message);
      return null;
    } finally {
      setBusy(null);
    }
  }

  async function markSent() {
    if (!result) return;
    const saved = dirty ? await save() : result.message;
    if (!saved) return;
    let target = pid;
    if (!target) {
      try {
        const r = await api<{ prospects: Record<string, string> }>("/api/prospects", { body: { companyIds: [companyId] } });
        target = r.prospects[companyId] ?? null;
        setPid(target);
      } catch (e) {
        return toast.error((e as Error).message);
      }
    }
    const channel = label(CHANNELS, saved.channel);
    setSentDefaults({
      type: CHANNEL_TO_INTERACTION[saved.channel] ?? "other",
      summary: `${saved.channel === "phone" ? "Appel (script préparé)" : `${channel} envoyé`}${saved.subject ? ` : ${saved.subject}` : ""}`.slice(0, 300),
      outcome: saved.channel === "phone" ? undefined : "sent",
      aiMessageId: saved.id,
    });
    setSentOpen(true);
  }

  async function copy() {
    const text = req.channel === "email" && subject ? `Objet : ${subject}\n\n${body}` : body;
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Copié dans le presse-papiers");
    } catch {
      toast.error("Copie impossible : sélectionnez le texte manuellement.");
    }
  }

  const status = result ? MESSAGE_STATUS[result.message.status] : null;
  const limit = req.channel === "linkedin" && req.length === "court" ? 300 : null;

  return (
    <Card>
      <CardHeader
        title={result ? `${label(CHANNELS, result.message.channel)} — ${result.message.purpose === "follow_up" ? "relance" : "premier contact"}` : "Générateur de message"}
        description="Brouillon à relire et adapter. Rien n'est envoyé par l'outil : copiez le texte puis marquez-le « envoyé »."
        actions={status ? <Badge tone={status.tone}>{status.label}</Badge> : null}
      />
      <div className="grid gap-4 p-4 lg:grid-cols-[280px_1fr]">
        <div className="grid content-start gap-3">
          <Field label="Canal">
            <NativeSelect value={req.channel} onChange={(e) => set("channel", e.target.value as Channel)}>
              {CHANNELS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field label="Objet du message">
            <NativeSelect value={req.purpose} onChange={(e) => set("purpose", e.target.value as MessageRequest["purpose"])}>
              <option value="first_contact">Premier contact</option>
              <option value="follow_up">Relance</option>
            </NativeSelect>
          </Field>
          <Field label="Service proposé">
            <NativeSelect value={req.service} onChange={(e) => set("service", e.target.value as MessageRequest["service"])}>
              {SERVICES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Ton">
              <NativeSelect value={req.tone} onChange={(e) => set("tone", e.target.value as MessageRequest["tone"])}>
                {TONES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Longueur">
              <NativeSelect value={req.length} onChange={(e) => set("length", e.target.value as MessageRequest["length"])}>
                {LENGTHS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </NativeSelect>
            </Field>
          </div>
          <Field label="Objectif">
            <NativeSelect value={req.objective} onChange={(e) => set("objective", e.target.value as MessageRequest["objective"])}>
              {OBJECTIVES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field label="Consigne (facultatif)">
            <Textarea value={req.instructions ?? ""} onChange={(e) => set("instructions", e.target.value)} rows={2} maxLength={600} placeholder="ex. mentionner notre réalisation pour un restaurant voisin" />
          </Field>
          <Field label="Moteur" hint={aiConfigured ? "Auto : IA si disponible, sinon modèles." : "IA non configurée : modèles rédigés par secteur."}>
            <NativeSelect value={engine} onChange={(e) => setEngine(e.target.value as typeof engine)} disabled={!aiConfigured}>
              <option value="auto">Auto</option>
              <option value="ai">IA</option>
              <option value="template">Modèles (sans IA)</option>
            </NativeSelect>
          </Field>
          <Button variant="primary" onClick={() => generate(false)} disabled={busy !== null}>
            {busy === "gen" ? <Loader2 className="size-4 animate-spin" /> : <Sparkles />}
            {result ? "Générer une nouvelle version" : "Générer"}
          </Button>
        </div>

        <div className="grid content-start gap-3">
          {busy === "gen" && !result ? (
            <div className="grid gap-2">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-48 w-full" />
            </div>
          ) : result ? (
            <>
              {result.warnings.length > 0 && (
                <ul className="grid gap-1 rounded-md border border-warning/30 bg-warning-wash px-3 py-2 text-xs text-warning-soft">
                  {result.warnings.map((w, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <TriangleAlert className="mt-0.5 size-3.5 shrink-0" />
                      {w}
                    </li>
                  ))}
                </ul>
              )}
              {req.channel === "email" && (
                <Field label="Objet">
                  <Input value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={300} />
                </Field>
              )}
              <Field label={req.channel === "phone" ? "Script" : "Message"} hint={limit ? `${body.length}/${limit} caractères (invitation LinkedIn)` : `${body.length} caractères`}>
                <Textarea value={body} onChange={(e) => setBody(e.target.value)} rows={req.channel === "phone" ? 18 : 12} maxLength={8000} className={cn(limit && body.length > limit && "border-danger/60")} />
              </Field>
              <div className="flex flex-wrap items-center gap-1.5">
                <Button size="sm" onClick={copy}>
                  <Copy />
                  Copier
                </Button>
                <Button size="sm" onClick={() => save("saved").then((m) => m && toast.success("Message enregistré"))} disabled={busy !== null}>
                  {busy === "save" ? <Loader2 className="size-4 animate-spin" /> : <Save />}
                  Enregistrer
                </Button>
                <Button size="sm" onClick={() => generate(true)} disabled={busy !== null}>
                  <RefreshCw />
                  Régénérer
                </Button>
                <Button size="sm" variant="primary" onClick={markSent} disabled={busy !== null || result.message.status === "sent"}>
                  {result.message.status === "sent" ? <Check /> : <Send />}
                  {result.message.status === "sent" ? "Envoyé" : "Marquer envoyé"}
                </Button>
                {dirty && <span className="text-xs text-warning-soft">Modifications non enregistrées</span>}
              </div>
              {(result.factsUsed.length > 0 || result.hypotheses.length > 0) && (
                <div className="grid gap-2 rounded-md border border-line bg-elevated px-3 py-2 text-xs">
                  {result.factsUsed.length > 0 && (
                    <div>
                      <p className="font-medium text-muted">Faits utilisés</p>
                      <ul className="mt-0.5 list-disc pl-4 text-subtle">
                        {result.factsUsed.map((f, i) => (
                          <li key={i}>{f}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {result.hypotheses.length > 0 && (
                    <div>
                      <p className="font-medium text-warning-soft">Hypothèses (à vérifier avant envoi)</p>
                      <ul className="mt-0.5 list-disc pl-4 text-subtle">
                        {result.hypotheses.map((f, i) => (
                          <li key={i}>{f}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
              <p className="text-xs text-subtle">
                Généré par {result.message.generator === "ai" ? `IA${result.message.model ? ` (${result.message.model})` : ""}` : "modèle rédigé par secteur"} le {formatDateTime(result.message.created_at)}.
              </p>
            </>
          ) : (
            <EmptyState icon={<Sparkles />} title="Aucun message généré" description="Choisissez les options puis cliquez sur « Générer ». Seuls les faits vérifiés de la fiche sont utilisés." />
          )}
        </div>
      </div>
      <InteractionDialog open={sentOpen} onOpenChange={setSentOpen} prospectId={pid} statuses={statuses} defaults={sentDefaults} onDone={() => router.refresh()} />
    </Card>
  );
}

function History({
  analyses,
  messages,
  onOpenAnalysis,
  onOpenMessage,
  doNotContact,
}: {
  analyses: FicheData["analyses"];
  messages: FicheData["messages"];
  onOpenAnalysis: (a: FicheData["analyses"][number]) => void;
  onOpenMessage: (m: MessageRow) => void;
  doNotContact: boolean;
}) {
  const router = useRouter();
  async function remove(id: string) {
    try {
      await api(`/api/ai/messages/${id}`, { method: "DELETE" });
      toast.success("Message supprimé");
      router.refresh();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }
  return (
    <Card>
      <Tabs defaultValue="messages">
        <div className="px-4 pt-2">
          <TabsList>
            <TabsTrigger value="messages">Messages ({messages.length})</TabsTrigger>
            <TabsTrigger value="analyses">Analyses ({analyses.length})</TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="messages">
          {messages.length ? (
            <ul className="divide-y divide-line">
              {messages.map((m) => {
                const st = MESSAGE_STATUS[m.status];
                return (
                  <li key={m.id} className="flex items-center gap-3 px-4 py-2.5">
                    <button type="button" className="min-w-0 flex-1 text-left disabled:cursor-not-allowed" onClick={() => onOpenMessage(m)} disabled={doNotContact}>
                      <p className="truncate text-[13px] text-fg">
                        {label(CHANNELS, m.channel)} · {m.purpose === "follow_up" ? "Relance" : "Premier contact"} · {label(SERVICES, m.service)}
                      </p>
                      <p className="truncate text-xs text-subtle">{m.subject ?? m.body.slice(0, 120)}</p>
                    </button>
                    <Badge tone={st?.tone ?? "neutral"}>{st?.label ?? m.status}</Badge>
                    <span className="hidden text-xs text-subtle sm:inline">{formatDateTime(m.sent_at ?? m.created_at)}</span>
                    <Button size="icon-sm" variant="ghost" aria-label="Supprimer" onClick={() => remove(m.id)}>
                      <Trash2 />
                    </Button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="px-4 py-6 text-center text-xs text-subtle">Aucun message pour cette entreprise.</p>
          )}
        </TabsContent>
        <TabsContent value="analyses">
          {analyses.length ? (
            <ul className="divide-y divide-line">
              {analyses.map((a) => (
                <li key={a.id}>
                  <button type="button" className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-hover" onClick={() => onOpenAnalysis(a)}>
                    <span className="min-w-0 flex-1 truncate text-[13px] text-fg">{ANALYSIS_LABEL[a.kind] ?? a.kind}</span>
                    <span className="text-xs text-subtle">{a.model}</span>
                    <span className="text-xs text-subtle">{formatDateTime(a.created_at)}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-4 py-6 text-center text-xs text-subtle">Aucune analyse pour cette entreprise.</p>
          )}
        </TabsContent>
      </Tabs>
    </Card>
  );
}
