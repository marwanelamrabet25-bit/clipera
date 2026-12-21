"use client";
import { useSyncExternalStore } from "react";

/**
 * État d'une requête média (taille d'écran, type de pointeur), à jour si elle change.
 * Côté serveur et au premier rendu, `serverValue` est utilisé : le rendu client suit ensuite l'appareil réel.
 */
export function useMediaQuery(query: string, serverValue = false): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const m = window.matchMedia(query);
      m.addEventListener("change", onChange);
      return () => m.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => serverValue,
  );
}
