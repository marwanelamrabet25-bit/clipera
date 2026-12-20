"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api-client";

export type StatusOption = { id: string; key: string; label: string; color: string; kind: string; position: number; is_default: boolean };
export type ListOption = { id: string; name: string; color: string; total: number | null };

let statusCache: StatusOption[] | null = null;

/** Statuts CRM et listes (chargés à la demande, mis en cache pour la session de page). */
export function useCrmMeta() {
  const [statuses, setStatuses] = useState<StatusOption[]>(statusCache ?? []);
  const [lists, setLists] = useState<ListOption[]>([]);
  const reloadLists = () =>
    api<{ lists: ListOption[] }>("/api/lists")
      .then((r) => setLists(r.lists ?? []))
      .catch(() => {});
  useEffect(() => {
    if (!statusCache) {
      api<{ statuses: StatusOption[] }>("/api/statuses")
        .then((r) => {
          statusCache = r.statuses ?? [];
          setStatuses(statusCache);
        })
        .catch(() => {});
    }
    void reloadLists();
  }, []);
  return { statuses, lists, reloadLists };
}
