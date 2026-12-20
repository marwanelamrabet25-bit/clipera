"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

/**
 * Exécute une action serveur avec état « en cours », notification et rafraîchissement des données de la page.
 * Retourne undefined en cas d'échec (l'erreur est affichée à l'utilisateur).
 */
export function useAction() {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  async function run<T>(key: string, fn: () => Promise<T>, success?: string | null | ((r: T) => string | null), opts: { refresh?: boolean } = {}): Promise<T | undefined> {
    setBusy(key);
    try {
      const r = await fn();
      const msg = typeof success === "function" ? success(r) : success;
      if (msg) toast.success(msg);
      if (opts.refresh !== false) router.refresh();
      return r;
    } catch (e) {
      toast.error((e as Error).message);
      return undefined;
    } finally {
      setBusy(null);
    }
  }
  return { busy, run, refresh: () => router.refresh() };
}

/** Valeur pour un champ datetime-local (heure locale). */
export function toLocalInput(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** Champ datetime-local → ISO 8601 avec fuseau. */
export function fromLocalInput(v: string): string | null {
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function atHour(daysFromNow: number, hour = 9): Date {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  d.setHours(hour, 0, 0, 0);
  return d;
}
