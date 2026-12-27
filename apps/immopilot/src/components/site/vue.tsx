"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { mesurer, retenirVariante } from "@/lib/mesure/client";
/** Compte les pages publiques consultées et les clics vers les tarifs, où que se trouve le lien. */
export function Vue() {
  const chemin = usePathname();
  useEffect(() => { mesurer("page_vue"); }, [chemin]);
  useEffect(() => { const f = (e: MouseEvent) => { if (e.target instanceof Element && e.target.closest('a[href$="#tarifs"]')) mesurer("tarifs_clic"); }; document.addEventListener("click", f, true); return () => document.removeEventListener("click", f, true); }, []);
  return null;
}
/** La version affichée pendant un test A/B, retenue le temps de la visite. */
export function VersionVue({ id }: { id: string | null }) { useEffect(() => { retenirVariante(id); }, [id]); return null; }
