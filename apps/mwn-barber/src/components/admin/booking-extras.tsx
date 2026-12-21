"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { Link2 } from "lucide-react";
import { linkBookingClient, saveInternalNote, searchClients } from "@/app/admin/actions/bookings";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input, Textarea } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { formatPhone } from "@/lib/phone";

export function InternalNote({ bookingId, initial }: { bookingId: string; initial: string }) {
  const [value, setValue] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [pending, start] = useTransition();
  const toast = useToast();
  const dirty = value.trim() !== saved.trim();
  return (
    <div className="space-y-2">
      <Textarea value={value} onChange={(e) => setValue(e.target.value)} rows={3} maxLength={2000} placeholder="Visible uniquement par toi." aria-label="Note interne" />
      {dirty && (
        <div className="flex justify-end gap-2">
          <Button size="sm" variant="ghost" onClick={() => setValue(saved)}>Annuler</Button>
          <Button
            size="sm"
            variant="primary"
            loading={pending}
            onClick={() =>
              start(async () => {
                const r = await saveInternalNote(bookingId, value);
                if (r.ok) {
                  setSaved(value);
                  toast.success("Note enregistrée");
                } else toast.error(r.error);
              })
            }
          >
            Enregistrer
          </Button>
        </div>
      )}
    </div>
  );
}

type Hit = { id: string; first_name: string; last_name: string; email: string | null; phone: string | null };

/** Rattache la réservation à une autre fiche (cas d'un client déjà connu sous d'autres coordonnées). */
export function LinkClientButton({ bookingId }: { bookingId: string }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [pending, start] = useTransition();
  const toast = useToast();
  const seq = useRef(0);

  useEffect(() => {
    if (q.trim().length < 2) return;
    const n = ++seq.current;
    const t = setTimeout(async () => {
      const r = await searchClients(q).catch(() => []);
      if (n === seq.current) setHits(r);
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 text-[13px] text-fg-3 hover:text-fg">
        <Link2 className="size-3.5" aria-hidden="true" /> Rattacher à une autre fiche client
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Rattacher à une fiche client" description="Les fiches ne sont jamais fusionnées automatiquement : choisis la bonne fiche." size="sm">
        <div className="space-y-3">
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nom, téléphone ou e-mail" autoFocus aria-label="Rechercher une fiche" />
          <ul className="divide-y divide-line overflow-hidden rounded-sm border border-line">
            {q.trim().length >= 2 && hits.length === 0 && <li className="px-3 py-2.5 text-[13px] text-fg-3">Aucune fiche trouvée.</li>}
            {q.trim().length >= 2 && hits.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() =>
                    start(async () => {
                      const r = await linkBookingClient(bookingId, c.id);
                      if (r.ok) {
                        toast.success(r.message ?? "Réservation rattachée");
                        setOpen(false);
                      } else toast.error(r.error);
                    })
                  }
                  className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left text-sm hover:bg-raised"
                >
                  <span className="text-fg">{c.first_name} {c.last_name}</span>
                  <span className="truncate text-[13px] text-fg-3">{c.phone ? formatPhone(c.phone) : c.email}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </Dialog>
    </>
  );
}
