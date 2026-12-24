"use client";

import { useSyncExternalStore } from "react";

/**
 * Le projet du visiteur, gardé dans l'onglet le temps de sa visite : métier choisi, nom de l'entreprise, commune.
 * Il personnalise les plans de page et préremplit le formulaire de maquette.
 * Stockage de session uniquement : rien n'est envoyé au serveur, tout disparaît à la fermeture de l'onglet.
 *
 * Ce fichier n'importe pas les textes des métiers (src/content/metiers.ts) : le formulaire s'en sert sans les télécharger.
 * Pour le contenu du métier choisi : useMetier() dans src/lib/use-metier.ts.
 */
export type Project = { metier: string | null; entreprise: string; commune: string };

const KEY = "webpro-projet";
const EMPTY: Project = { metier: null, entreprise: "", commune: "" };

let state: Project | null = null;
const listeners = new Set<() => void>();

export function readProject(): Project {
  if (state) return state;
  state = EMPTY;
  try {
    const raw = window.sessionStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<Project>;
      state = {
        metier: typeof p.metier === "string" ? p.metier.slice(0, 40) : null,
        entreprise: typeof p.entreprise === "string" ? p.entreprise.slice(0, 120) : "",
        commune: typeof p.commune === "string" ? p.commune.slice(0, 80) : "",
      };
    }
  } catch {
    // Stockage indisponible (navigation privée stricte) : le projet reste en mémoire.
  }
  return state;
}

export function updateProject(patch: Partial<Project>) {
  state = { ...readProject(), ...patch };
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Idem : la personnalisation continue sans être mémorisée.
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

/** Rendu serveur et hydratation : projet vide. La valeur mémorisée s'applique juste après. */
export const useProject = () => useSyncExternalStore(subscribe, readProject, () => EMPTY);
