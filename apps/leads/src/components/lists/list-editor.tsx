"use client";

import { Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";
import { STATUS_DOT } from "@/components/ui/misc";
import { Dialog, DialogContent } from "@/components/ui/overlays";
import { api } from "@/lib/api-client";
import { useOpenSession } from "@/lib/use-open-session";
import { cn } from "@/lib/utils";

export const LIST_COLORS = ["blue", "sky", "violet", "emerald", "green", "amber", "orange", "rose", "red", "slate"] as const;

type ListEditorProps = {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  list?: {
    id: string;
    name: string;
    description: string;
    color: string;
  } | null;
  onDone: (id: string) => void;
};

/** Création ou modification d'une liste (nom, description, couleur). */
export function ListEditor({ open, ...props }: ListEditorProps) {
  const session = useOpenSession(open);
  return (
    <Dialog open={open} onOpenChange={props.onOpenChange}>
      <ListForm key={session} {...props} />
    </Dialog>
  );
}

function ListForm({ onOpenChange, list, onDone }: Omit<ListEditorProps, "open">) {
  const [name, setName] = useState(list?.name ?? "");
  const [description, setDescription] = useState(list?.description ?? "");
  const [color, setColor] = useState<string>(list?.color ?? "blue");
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!name.trim()) return toast.error("Donnez un nom à la liste.");
    setBusy(true);
    try {
      const body = {
        name: name.trim(),
        description: description.trim(),
        color,
      };
      if (list) {
        await api(`/api/lists/${list.id}`, { method: "PATCH", body });
        toast.success("Liste modifiée");
        onDone(list.id);
      } else {
        const r = await api<{ list: { id: string } }>("/api/lists", { body });
        toast.success("Liste créée");
        onDone(r.list.id);
      }
      onOpenChange(false);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <DialogContent
      title={list ? "Modifier la liste" : "Nouvelle liste"}
      footer={
        <>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Annuler
          </Button>
          <Button variant="primary" onClick={submit} disabled={busy}>
            {busy && <Loader2 className="size-4 animate-spin" />}
            {list ? "Enregistrer" : "Créer"}
          </Button>
        </>
      }
    >
      <form
        className="grid gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <Field label="Nom">
          <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} autoFocus placeholder="ex. Restaurants Lyon sans site" />
        </Field>
        <Field label="Description (facultatif)">
          <Textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500} rows={2} />
        </Field>
        <Field label="Couleur">
          <div className="flex flex-wrap gap-1.5">
            {LIST_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={c}
                aria-pressed={color === c}
                onClick={() => setColor(c)}
                className={cn("flex size-7 items-center justify-center rounded-md border", color === c ? "border-primary-line bg-primary-wash" : "border-line hover:bg-hover")}
              >
                <span className={cn("size-3 rounded-full", STATUS_DOT[c])} />
              </button>
            ))}
          </div>
        </Field>
      </form>
    </DialogContent>
  );
}
