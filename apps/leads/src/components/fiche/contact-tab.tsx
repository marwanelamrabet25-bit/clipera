"use client";

import { Copy, ExternalLink, Globe, Loader2, Mail, MoreHorizontal, Pencil, Phone, Plus, Share2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { CONFIDENCE_LABEL, DataValue, PROVIDER_LABEL } from "@/components/data/badges";
import { Button } from "@/components/ui/button";
import { Field, Input, NativeSelect } from "@/components/ui/input";
import { Badge, Card, CardHeader } from "@/components/ui/misc";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/overlays";
import type { FicheData } from "@/domain/companies/fiche";
import { NETWORK_LABEL } from "@/domain/messages/facts";
import { api } from "@/lib/api-client";
import { useAction } from "@/lib/use-action";
import { formatDate } from "@/lib/utils";

const STATUS: Record<string, { label: string; tone: "green" | "neutral" | "red" | "orange" }> = {
  verified: { label: "Vérifié", tone: "green" },
  unverified: { label: "Non vérifié", tone: "neutral" },
  invalid: { label: "Invalide", tone: "red" },
  outdated: { label: "Obsolète", tone: "orange" },
};

type Row = { id: string; table: "contact" | "social"; kind: string; value: string; href: string; label: string | null; source: string; sourceUrl: string | null; confidence: string; status: string; verifiedAt: string; firstSeen: string };

export function ContactTab({ data }: { data: FicheData }) {
  const { busy, run } = useAction();
  const c = data.company;
  const rows: Row[] = [
    ...data.contacts.map((x) => ({
      id: x.id,
      table: "contact" as const,
      kind: x.kind,
      value: x.value,
      href: x.kind === "phone" ? `tel:${x.value_normalized}` : x.kind === "email" ? `mailto:${x.value}` : x.value,
      label: x.label,
      source: x.source,
      sourceUrl: x.source_url,
      confidence: x.confidence,
      status: x.status,
      verifiedAt: x.last_verified_at,
      firstSeen: x.first_seen_at,
    })),
    ...data.socials.map((x) => ({
      id: x.id,
      table: "social" as const,
      kind: x.network,
      value: x.handle ? `@${x.handle}` : x.url,
      href: x.url,
      label: NETWORK_LABEL[x.network] ?? x.network,
      source: x.source,
      sourceUrl: x.source_url,
      confidence: x.confidence,
      status: x.status,
      verifiedAt: x.last_verified_at,
      firstSeen: x.first_seen_at,
    })),
  ];
  const groups = [
    { id: "phone", title: "Téléphones", icon: <Phone />, rows: rows.filter((r) => r.table === "contact" && r.kind === "phone") },
    { id: "email", title: "E-mails", icon: <Mail />, rows: rows.filter((r) => r.table === "contact" && r.kind === "email") },
    { id: "website", title: "Site officiel", icon: <Globe />, rows: rows.filter((r) => r.table === "contact" && r.kind === "website") },
    { id: "social", title: "Réseaux sociaux", icon: <Share2 />, rows: rows.filter((r) => r.table === "social") },
  ];

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
      <Card>
        <CardHeader
          title="Coordonnées professionnelles"
          description="Coordonnées publiées par l'entreprise ou saisies par vous. Chaque valeur garde sa source, sa date et son statut de vérification."
        />
        <div className="divide-y divide-line">
          {groups.map((g) => (
            <section key={g.id} className="px-4 py-3">
              <h4 className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted [&_svg]:size-3.5">
                {g.icon}
                {g.title}
              </h4>
              {g.rows.length ? (
                <ul className="grid gap-2">
                  {g.rows.map((r) => (
                    <li key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <a
                        href={r.href}
                        target={r.href.startsWith("http") ? "_blank" : undefined}
                        rel="noopener noreferrer"
                        className={r.status === "invalid" || r.status === "outdated" ? "text-[13px] text-subtle line-through" : "text-[13px] text-fg hover:text-primary-soft"}
                      >
                        {r.value}
                      </a>
                      {r.label && r.table === "contact" ? <span className="text-xs text-subtle">{r.label}</span> : null}
                      {r.table === "social" ? <span className="text-xs text-subtle">{r.label}</span> : null}
                      <Badge tone={STATUS[r.status]?.tone ?? "neutral"}>{STATUS[r.status]?.label ?? r.status}</Badge>
                      <span className="text-xs text-subtle">
                        {PROVIDER_LABEL[r.source] ?? r.source} · {CONFIDENCE_LABEL[r.confidence] ?? r.confidence} · vérifié le {formatDate(r.verifiedAt)}
                        {r.sourceUrl ? (
                          <a href={r.sourceUrl} target="_blank" rel="noopener noreferrer" className="ml-1 text-primary-soft hover:underline">
                            page source <ExternalLink className="inline size-3" />
                          </a>
                        ) : null}
                      </span>
                      <span className="ml-auto flex items-center gap-0.5">
                        <Button
                          size="icon-sm"
                          variant="ghost"
                          aria-label="Copier"
                          onClick={() => navigator.clipboard.writeText(r.table === "social" ? r.href : r.value).then(() => toast.success("Copié"), () => toast.error("Copie impossible"))}
                        >
                          <Copy />
                        </Button>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button size="icon-sm" variant="ghost" aria-label="Statut de vérification" disabled={busy !== null}>
                              {busy === r.id ? <Loader2 className="animate-spin" /> : <MoreHorizontal />}
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent>
                            <DropdownMenuLabel>Statut de la coordonnée</DropdownMenuLabel>
                            {Object.entries(STATUS).map(([k, v]) => (
                              <DropdownMenuItem key={k} disabled={k === r.status} onSelect={() => run(r.id, () => api(`/api/contacts/${r.id}`, { method: "PATCH", body: { status: k, table: r.table } }), `Marquée « ${v.label} »`)}>
                                {v.label}
                              </DropdownMenuItem>
                            ))}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <DataValue state={g.id === "website" && c.website_status === "unknown" ? "unknown" : "not_found"} />
              )}
            </section>
          ))}
        </div>
        <p className="border-t border-line px-4 py-3 text-xs text-subtle">
          « Non trouvé » signifie absent des sources consultées, pas inexistant. Respectez toute demande d&apos;opposition : marquez l&apos;entreprise « Ne plus contacter » au moindre refus.
        </p>
      </Card>

      <div className="grid content-start gap-4">
        <WebsiteEditor companyId={c.id} current={c.website_url} />
        <AddContact companyId={c.id} />
      </div>
    </div>
  );
}

function WebsiteEditor({ companyId, current }: { companyId: string; current: string | null }) {
  const { busy, run } = useAction();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(current ?? "");
  return (
    <Card>
      <CardHeader
        title="Site officiel"
        actions={
          !editing && (
            <Button size="sm" variant="ghost" onClick={() => setEditing(true)}>
              <Pencil />
              {current ? "Corriger" : "Ajouter"}
            </Button>
          )
        }
      />
      <div className="grid gap-2 p-4">
        {editing ? (
          <>
            <Input value={value} onChange={(e) => setValue(e.target.value)} placeholder="https://www.exemple.fr" maxLength={500} autoFocus />
            <p className="text-xs text-subtle">Un lien de réseau social ou d&apos;annuaire n&apos;est pas un site officiel : ajoutez-le plutôt comme réseau social.</p>
            <div className="flex gap-1.5">
              <Button
                size="sm"
                variant="primary"
                disabled={busy !== null}
                onClick={async () => {
                  const r = await run("site", () => api(`/api/companies/${companyId}`, { method: "PATCH", body: { websiteUrl: value.trim() || null } }), value.trim() ? "Site enregistré (score recalculé)" : "Site retiré");
                  if (r) setEditing(false);
                }}
              >
                {busy === "site" && <Loader2 className="size-4 animate-spin" />}
                Enregistrer
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
                Annuler
              </Button>
            </div>
          </>
        ) : current ? (
          <a href={current} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 break-all text-[13px] text-primary-soft hover:underline">
            {current}
            <ExternalLink className="size-3 shrink-0" />
          </a>
        ) : (
          <DataValue state="not_found" />
        )}
      </div>
    </Card>
  );
}

function AddContact({ companyId }: { companyId: string }) {
  const { busy, run } = useAction();
  const [kind, setKind] = useState<"phone" | "email" | "social">("phone");
  const [value, setValue] = useState("");
  const [labelText, setLabelText] = useState("");
  return (
    <Card>
      <CardHeader title="Ajouter une coordonnée" description="Saisie manuelle (source « manuel », confiance élevée)." />
      <form
        className="grid gap-3 p-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const r = await run("add", () => api(`/api/companies/${companyId}/contacts`, { body: { kind, value: value.trim(), label: labelText.trim() || undefined } }), "Coordonnée ajoutée");
          if (r) {
            setValue("");
            setLabelText("");
          }
        }}
      >
        <Field label="Type">
          <NativeSelect value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>
            <option value="phone">Téléphone</option>
            <option value="email">E-mail professionnel</option>
            <option value="social">Réseau social (lien)</option>
          </NativeSelect>
        </Field>
        <Field label="Valeur">
          <Input value={value} onChange={(e) => setValue(e.target.value)} required minLength={3} maxLength={500} placeholder={kind === "phone" ? "01 23 45 67 89" : kind === "email" ? "contact@exemple.fr" : "https://www.instagram.com/…"} />
        </Field>
        {kind !== "social" && (
          <Field label="Libellé (facultatif)">
            <Input value={labelText} onChange={(e) => setLabelText(e.target.value)} maxLength={80} placeholder="ex. Accueil, Gérant" />
          </Field>
        )}
        <Button type="submit" size="sm" disabled={busy !== null || value.trim().length < 3}>
          {busy === "add" ? <Loader2 className="size-4 animate-spin" /> : <Plus />}
          Ajouter
        </Button>
      </form>
    </Card>
  );
}
