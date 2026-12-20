"use client";
import { Command } from "cmdk";
import { Building2, Loader2, Plus, Search } from "lucide-react";
import { Dialog as RDialog } from "radix-ui";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { NAV } from "./nav";

type Hit = { id: string; name: string; city: string | null; category: string | null; prospect: boolean };

export function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [rawHits, setHits] = useState<Hit[]>([]);
  const [loading, setLoading] = useState(false);
  const ctrl = useRef<AbortController | null>(null);
  const hits = q.trim().length < 2 ? [] : rawHits;

  useEffect(() => {
    if (!open) return;
    const term = q.trim();
    if (term.length < 2) return;
    const t = setTimeout(async () => {
      ctrl.current?.abort();
      ctrl.current = new AbortController();
      setLoading(true);
      try {
        const res = await fetch(`/api/companies/lookup?q=${encodeURIComponent(term)}`, { signal: ctrl.current.signal });
        if (res.ok) setHits(((await res.json()) as { items: Hit[] }).items);
      } catch {
        /* requête annulée */
      } finally {
        setLoading(false);
      }
    }, 180);
    return () => clearTimeout(t);
  }, [q, open]);

  const go = (href: string) => {
    onOpenChange(false);
    setQ("");
    router.push(href);
  };

  return (
    <RDialog.Root open={open} onOpenChange={onOpenChange}>
      <RDialog.Portal>
        <RDialog.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px]" />
        <RDialog.Content className="fixed left-1/2 top-[14vh] z-50 w-[calc(100vw-2rem)] max-w-xl -translate-x-1/2 overflow-hidden rounded-xl border border-line-strong bg-elevated shadow-pop outline-none">
          <RDialog.Title className="sr-only">Recherche globale</RDialog.Title>
          <RDialog.Description className="sr-only">Rechercher une entreprise ou une page</RDialog.Description>
          <Command shouldFilter={false} className="flex flex-col" loop>
            <div className="flex items-center gap-2 border-b border-line px-3">
              {loading ? <Loader2 className="size-4 animate-spin text-subtle" /> : <Search className="size-4 text-subtle" />}
              <Command.Input value={q} onValueChange={setQ} placeholder="Rechercher une entreprise, un SIRET, une page…" className="h-11 flex-1 bg-transparent text-sm text-fg outline-none placeholder:text-subtle" />
            </div>
            <Command.List className="max-h-[50vh] overflow-y-auto p-1.5">
              {q.trim().length >= 2 && !loading && hits.length === 0 && <Command.Empty className="px-3 py-6 text-center text-[13px] text-subtle">Aucune entreprise enregistrée ne correspond.</Command.Empty>}
              {hits.length > 0 && (
                <Command.Group heading="Entreprises" className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:text-subtle">
                  {hits.map((h) => (
                    <Command.Item key={h.id} value={h.id} onSelect={() => go(`/prospects/${h.id}`)} className="flex cursor-default items-center gap-2.5 rounded-md px-2 py-2 text-[13px] data-[selected=true]:bg-hover">
                      <Building2 className="size-4 text-subtle" />
                      <span className="truncate text-fg">{h.name}</span>
                      <span className="truncate text-xs text-subtle">{[h.category, h.city].filter(Boolean).join(" · ")}</span>
                      {h.prospect && <span className="ml-auto text-[11px] text-primary-soft">Suivi</span>}
                    </Command.Item>
                  ))}
                </Command.Group>
              )}
              <Command.Group heading="Actions" className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:text-subtle">
                <Command.Item onSelect={() => go("/search")} className="flex items-center gap-2.5 rounded-md px-2 py-2 text-[13px] data-[selected=true]:bg-hover">
                  <Plus className="size-4 text-subtle" /> Nouvelle recherche
                </Command.Item>
                <Command.Item onSelect={() => go("/lists?nouvelle=1")} className="flex items-center gap-2.5 rounded-md px-2 py-2 text-[13px] data-[selected=true]:bg-hover">
                  <Plus className="size-4 text-subtle" /> Nouvelle liste
                </Command.Item>
              </Command.Group>
              <Command.Group heading="Pages" className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:text-subtle">
                {NAV.flatMap((s) => s.items)
                  .filter((i) => !q || i.label.toLowerCase().includes(q.toLowerCase()) || q.length >= 2)
                  .map((i) => (
                    <Command.Item key={i.href} onSelect={() => go(i.href)} className="flex items-center gap-2.5 rounded-md px-2 py-2 text-[13px] data-[selected=true]:bg-hover">
                      <i.icon className="size-4 text-subtle" /> {i.label}
                    </Command.Item>
                  ))}
              </Command.Group>
            </Command.List>
          </Command>
        </RDialog.Content>
      </RDialog.Portal>
    </RDialog.Root>
  );
}
