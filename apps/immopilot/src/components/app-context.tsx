"use client";
import { createContext, useContext } from "react";
import type { Caps, Member } from "@/lib/session";
import type { Role } from "@/lib/constants";
import type { Acces } from "@/lib/abonnement/etat";

export type AppData = {
  uid: string; firstName: string; fullName: string; email: string; org: string; orgName: string; role: Role; caps: Caps; members: Member[];
  memberships: { id: string; name: string; role: Role }[]; stages: { id: string; label: string; kind: string; position: number }[]; statuses: { id: string; label: string; category: string; position: number }[];
  today: string; acces: Acces; /** Administration de PILOT IMMO, et non d’une agence. */ pilote: boolean; prefs: { rappels?: boolean; resume?: boolean };
};
const Ctx = createContext<AppData | null>(null);
export const AppProvider = Ctx.Provider;
export const useApp = () => { const v = useContext(Ctx); if (!v) throw new Error("AppProvider manquant"); return v; };
export function MemberName({ id, fallback = "Non attribué" }: { id: string | null | undefined; fallback?: string }) { const { members } = useApp(); return <>{members.find((m) => m.id === id)?.name ?? fallback}</>; }
