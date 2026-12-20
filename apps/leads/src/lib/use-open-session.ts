"use client";

import { useState } from "react";

/**
 * Numéro de « session » d'une boîte de dialogue, incrémenté à chaque ouverture.
 * Utilisé comme `key` du contenu : le formulaire repart de ses valeurs initiales à chaque
 * ouverture, sans effet de synchronisation, et reste monté pendant l'animation de fermeture.
 */
export function useOpenSession(open: boolean): number {
  const [session, setSession] = useState(open ? 1 : 0);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setSession((s) => s + 1);
  }
  return session;
}
