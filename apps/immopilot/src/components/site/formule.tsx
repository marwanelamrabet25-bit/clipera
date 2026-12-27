"use client";
import Link from "next/link";
import { createContext, useContext, useMemo, useState } from "react";
import type { Formule } from "@/content/offre";
import { mesurer } from "@/lib/mesure/client";
import type { Lieu } from "@/lib/mesure/evenements";
import { cn } from "@/lib/utils";
import { boutonSite } from "./bouton";
const Ctx = createContext<{ formule: Formule | null; choisir: (f: Formule) => void }>({ formule: null, choisir: () => {} });
/** La formule choisie dans les tarifs suit le visiteur jusqu'à l'inscription. Elle vit dans la page : rien n'est stocké sur l'appareil. */
export function FormuleProvider({ children }: { children: React.ReactNode }) {
  const [formule, choisir] = useState<Formule | null>(null); const v = useMemo(() => ({ formule, choisir }), [formule]);
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>;
}
export const useFormule = () => useContext(Ctx);
/** Le seul bouton d'inscription du site : partout la même destination. */
export function Commencer({ lieu, children, formule: imposee, className, ...style }: { lieu: Lieu; children: React.ReactNode; formule?: Formule; className?: string } & Parameters<typeof boutonSite>[0]) {
  const { formule } = useFormule(); const f = imposee ?? formule;
  return <Link href={f ? `/inscription?formule=${f}` : "/inscription"} onClick={() => mesurer("cta", { lieu, ...(f ? { formule: f } : {}) })} className={cn(boutonSite(style), className)}>{children}</Link>;
}
