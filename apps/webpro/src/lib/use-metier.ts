"use client";

import { metierById, type Metier } from "@/content/metiers";
import { useProject } from "./project-store";

/** Le métier choisi par le visiteur, avec tous ses textes (celui par défaut tant qu'il n'a rien choisi). */
export function useMetier(): Metier {
  return metierById(useProject().metier);
}
