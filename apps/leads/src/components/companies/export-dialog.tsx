"use client";

import { Download, Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox, Dialog, DialogContent } from "@/components/ui/overlays";
import { DEFAULT_EXPORT_COLUMNS, EXPORT_COLUMNS } from "@/domain/export/columns";
import { download } from "@/lib/api-client";
import { cn } from "@/lib/utils";

export type ExportScope = { scope: "selection" | "list" | "search" | "tracked" | "sector" | "status"; ids?: string[]; listId?: string; jobId?: string; statusKey?: string; sector?: string; label?: string };

const GROUPS = ["Identité", "Localisation", "Contact", "Digital", "Commercial", "Traçabilité"] as const;

/** Export CSV / XLSX avec choix des colonnes (sources et dates de vérification incluses par défaut). */
export function ExportDialog({ open, onOpenChange, scope }: { open: boolean; onOpenChange: (o: boolean) => void; scope: ExportScope }) {
  const [cols, setCols] = useState<string[]>(DEFAULT_EXPORT_COLUMNS);
  const [format, setFormat] = useState<"csv" | "xlsx">("xlsx");
  const [busy, setBusy] = useState(false);
  const effective: ExportScope = scope.ids?.length ? { ...scope, scope: "selection" } : scope;

  async function run() {
    setBusy(true);
    try {
      await download("/api/export", { ...effective, label: undefined, format, columns: cols });
      toast.success("Export prêt");
      onOpenChange(false);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const toggle = (k: string) => setCols((c) => (c.includes(k) ? c.filter((x) => x !== k) : [...c, k]));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        wide
        title="Exporter"
        description={effective.scope === "selection" ? `${effective.ids?.length ?? 0} entreprise(s) sélectionnée(s)` : (scope.label ?? "Export")}
        footer={
          <>
            <div className="mr-auto flex items-center gap-1 rounded-lg border border-line p-0.5">
              {(["xlsx", "csv"] as const).map((f) => (
                <button key={f} onClick={() => setFormat(f)} className={cn("rounded-md px-2.5 py-1 text-xs uppercase", format === f ? "bg-overlay text-fg" : "text-muted hover:text-fg")} aria-pressed={format === f}>
                  {f}
                </button>
              ))}
            </div>
            <Button variant="ghost" onClick={() => onOpenChange(false)}>
              Annuler
            </Button>
            <Button onClick={run} disabled={busy || !cols.length}>
              {busy ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
              Exporter
            </Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-3">
          {GROUPS.map((g) => (
            <fieldset key={g}>
              <legend className="mb-1.5 text-xs font-medium text-muted">{g}</legend>
              <div className="grid gap-1">
                {EXPORT_COLUMNS.filter((c) => c.group === g).map((c) => (
                  <label key={c.key} className="flex cursor-pointer items-center gap-2 text-[13px]">
                    <Checkbox checked={cols.includes(c.key)} onCheckedChange={() => toggle(c.key)} />
                    {c.label}
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
        <p className="mt-4 text-xs text-subtle">
          Les données OpenStreetMap sont sous licence ODbL (attribution « © contributeurs OpenStreetMap »). Les valeurs commençant par = + - @ sont neutralisées pour la sécurité des tableurs.
        </p>
      </DialogContent>
    </Dialog>
  );
}
