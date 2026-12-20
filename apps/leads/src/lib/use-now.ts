"use client";

import { useSyncExternalStore } from "react";

/**
 * Heure courante partagée par les composants clients, rafraîchie chaque minute.
 * Côté serveur et pendant l'hydratation, la valeur est `null` : les indicateurs dépendant
 * de l'heure (retard, échéance) n'apparaissent qu'une fois le client monté, sans écart d'hydratation.
 */
let current = Date.now();
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | null = null;

function tick() {
  current = Date.now();
  for (const l of listeners) l();
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  if (!timer) {
    current = Date.now();
    timer = setInterval(tick, 60_000);
  }
  return () => {
    listeners.delete(cb);
    if (!listeners.size && timer) {
      clearInterval(timer);
      timer = null;
    }
  };
}

const getSnapshot = () => current;
const getServerSnapshot = () => null;

export function useNow(): number | null {
  return useSyncExternalStore<number | null>(subscribe, getSnapshot, getServerSnapshot);
}
