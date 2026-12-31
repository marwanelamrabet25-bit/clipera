"use client";

import { useSyncExternalStore } from "react";
import { CONSENT_MAX_AGE } from "@/config/tracking";

/**
 * Choix du visiteur sur les cookies de mesure, gardé dans son navigateur (rien n'est envoyé au serveur).
 * `null` : pas encore de choix, ou choix trop ancien → le bandeau s'affiche.
 */
export type Consent = "accepted" | "refused";
type Snapshot = { choice: Consent | null; open: boolean };

const KEY = "webpro-cookies";
/** Côté serveur et pendant l'hydratation : rien n'est affiché, rien n'est chargé. */
const SERVER: Snapshot = { choice: null, open: false };

let state: Snapshot | null = null;
const listeners = new Set<() => void>();

function read(): Snapshot {
  if (state) return state;
  let choice: Consent | null = null;
  try {
    const saved = JSON.parse(window.localStorage.getItem(KEY) ?? "null") as { choice?: unknown; at?: unknown } | null;
    const fresh = typeof saved?.at === "number" && Date.now() - saved.at < CONSENT_MAX_AGE;
    if (fresh && (saved?.choice === "accepted" || saved?.choice === "refused")) choice = saved.choice;
  } catch {
    // Stockage indisponible ou illisible : le choix est simplement redemandé.
  }
  state = { choice, open: choice === null };
  return state;
}

function set(next: Snapshot) {
  state = next;
  listeners.forEach((l) => l());
}

export function saveConsent(choice: Consent) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ choice, at: Date.now() }));
  } catch {
    // Le choix vaut alors pour la visite en cours.
  }
  set({ choice, open: false });
}

/** Rouvre le bandeau (lien « Gérer les cookies » du pied de page) : changer d'avis est aussi simple que choisir. */
export const reopenConsent = () => set({ ...read(), open: true });

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export const useConsent = () => useSyncExternalStore(subscribe, read, () => SERVER);
