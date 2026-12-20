"use client";

import { ArrowDown, ArrowUp, Check, Loader2, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { LIST_COLORS } from "@/components/lists/list-editor";
import { Button } from "@/components/ui/button";
import { Input, NativeSelect } from "@/components/ui/input";
import { Badge, Card, CardHeader, STATUS_DOT } from "@/components/ui/misc";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/overlays";
import { api } from "@/lib/api-client";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";

export type StatusRow = { id: string; key: string; label: string; color: string; kind: string; position: number; is_default: boolean };

const KINDS = [
  { id: "open", label: "En cours" },
  { id: "won", label: "Gagné (client)" },
  { id: "lost", label: "Perdu" },
  { id: "blocked", label: "Ne plus contacter" },
] as const;

/** Statuts du pipeline : libellé, couleur, nature, ordre. */
export function StatusesEditor({ statuses }: { statuses: StatusRow[] }) {
  const { busy, run } = useAction();
  const [rows, setRows] = useState(statuses);
  const [label, setLabel] = useState("");
  const [kind, setKind] = useState<string>("open");
  const [prevStatuses, setPrevStatuses] = useState(statuses);
  if (prevStatuses !== statuses) {
    setPrevStatuses(statuses);
    setRows(statuses);
  }

  async function move(i: number, d: -1 | 1) {
    const j = i + d;
    if (j < 0 || j >= rows.length) return;
    const next = [...rows];
    [next[i], next[j]] = [next[j]!, next[i]!];
    setRows(next);
    await run("order", () => api("/api/statuses", { method: "PUT", body: { order: next.map((r) => r.id) } }), null);
  }

  return (
    <Card>
      <CardHeader title="Statuts du pipeline" description="Un statut « Ne plus contacter » marque l'entreprise comme opposée et annule ses relances. Chaque changement de statut est historisé." />
      <ul className="divide-y divide-line">
        {rows.map((s, i) => (
          <StatusLine key={s.id} s={s} first={i === 0} last={i === rows.length - 1} onMove={(d) => move(i, d)} busy={busy !== null} run={run} />
        ))}
      </ul>
      <form
        className="flex flex-wrap items-center gap-2 border-t border-line px-4 py-3"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!label.trim()) return;
          const r = await run("add", () => api("/api/statuses", { body: { label: label.trim(), color: "blue", kind } }), "Statut ajouté");
          if (r) setLabel("");
        }}
      >
        <Input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Nouveau statut" maxLength={60} className="w-56" />
        <NativeSelect value={kind} onChange={(e) => setKind(e.target.value)} className="w-44">
          {KINDS.map((k) => (
            <option key={k.id} value={k.id}>
              {k.label}
            </option>
          ))}
        </NativeSelect>
        <Button type="submit" size="sm" disabled={!label.trim() || busy !== null}>
          {busy === "add" ? <Loader2 className="size-4 animate-spin" /> : <Plus />}
          Ajouter
        </Button>
      </form>
    </Card>
  );
}

function StatusLine({
  s,
  first,
  last,
  onMove,
  busy,
  run,
}: {
  s: StatusRow;
  first: boolean;
  last: boolean;
  onMove: (d: -1 | 1) => void;
  busy: boolean;
  run: ReturnType<typeof useAction>["run"];
}) {
  const [label, setLabel] = useState(s.label);
  const [prevLabel, setPrevLabel] = useState(s.label);
  if (prevLabel !== s.label) {
    setPrevLabel(s.label);
    setLabel(s.label);
  }
  const patch = (body: Record<string, unknown>, msg: string) => run(`p-${s.id}`, () => api(`/api/statuses/${s.id}`, { method: "PATCH", body }), msg);
  return (
    <li className="flex flex-wrap items-center gap-2 px-4 py-2">
      <div className="flex flex-col">
        <Button size="icon-sm" variant="ghost" className="h-4" aria-label="Monter" disabled={first || busy} onClick={() => onMove(-1)}>
          <ArrowUp />
        </Button>
        <Button size="icon-sm" variant="ghost" className="h-4" aria-label="Descendre" disabled={last || busy} onClick={() => onMove(1)}>
          <ArrowDown />
        </Button>
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button size="icon-sm" variant="ghost" aria-label="Couleur">
            <span className={cn("size-3 rounded-full", STATUS_DOT[s.color])} />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="grid grid-cols-5 gap-1 p-2">
          {LIST_COLORS.map((c) => (
            <DropdownMenuItem key={c} className="justify-center p-1.5" onSelect={() => patch({ color: c }, "Couleur modifiée")} aria-label={c}>
              <span className={cn("size-3.5 rounded-full", STATUS_DOT[c])} />
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <Input value={label} onChange={(e) => setLabel(e.target.value)} maxLength={60} className="w-56" onKeyDown={(e) => e.key === "Enter" && label.trim() && label !== s.label && patch({ label: label.trim() }, "Statut renommé")} />
      {label !== s.label && label.trim() && (
        <Button size="icon-sm" variant="ghost" aria-label="Enregistrer le libellé" onClick={() => patch({ label: label.trim() }, "Statut renommé")}>
          <Check />
        </Button>
      )}
      <NativeSelect value={s.kind} onChange={(e) => patch({ kind: e.target.value }, "Nature du statut modifiée")} className="w-44">
        {KINDS.map((k) => (
          <option key={k.id} value={k.id}>
            {k.label}
          </option>
        ))}
      </NativeSelect>
      {s.is_default && <Badge tone="blue">Par défaut</Badge>}
      <Button
        size="icon-sm"
        variant="ghost"
        className="ml-auto"
        aria-label={`Supprimer ${s.label}`}
        disabled={s.is_default}
        onClick={() => {
          if (confirm(`Supprimer « ${s.label} » ? Les prospects concernés passeront au statut par défaut.`)) void run(`d-${s.id}`, () => api(`/api/statuses/${s.id}`, { method: "DELETE" }), "Statut supprimé");
        }}
      >
        <Trash2 />
      </Button>
    </li>
  );
}
