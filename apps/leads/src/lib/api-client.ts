"use client";

/** Appels aux Route Handlers : erreurs structurées converties en messages lisibles. */
export class ClientApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export async function api<T = unknown>(url: string, init: { method?: string; body?: unknown; signal?: AbortSignal } = {}): Promise<T> {
  const res = await fetch(url, {
    method: init.method ?? (init.body !== undefined ? "POST" : "GET"),
    headers: init.body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    signal: init.signal,
    cache: "no-store",
  });
  if (res.status === 401) {
    // Rechargement complet volontaire : l'état client d'une session expirée est abandonné.
    window.location.assign(new URL(`/login?suite=${encodeURIComponent(window.location.pathname)}`, window.location.origin).href);
    throw new ClientApiError(401, "signed_out", "Session expirée.");
  }
  const data = (await res.json().catch(() => null)) as { error?: { code?: string; message?: string } } | null;
  if (!res.ok) throw new ClientApiError(res.status, data?.error?.code ?? "error", data?.error?.message ?? `Erreur ${res.status}`);
  return data as T;
}

/** Téléchargement d'un fichier produit par une route POST (exports). */
export async function download(url: string, body: unknown): Promise<void> {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
    throw new ClientApiError(res.status, "error", data?.error?.message ?? `Erreur ${res.status}`);
  }
  const blob = await res.blob();
  const name = /filename="([^"]+)"/.exec(res.headers.get("Content-Disposition") ?? "")?.[1] ?? "export";
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
