import { BarChart3, Building2, CalendarDays, CheckSquare, FileText, Footprints, Gauge, Handshake, Megaphone, ScrollText, Settings, Sparkles, Users, UsersRound, type LucideIcon } from "lucide-react";
export type NavItem = { href: string; label: string; icon: LucideIcon; short?: string };
export const NAV: { title?: string; items: NavItem[] }[] = [
  { items: [{ href: "/tableau-de-bord", label: "Tableau de bord", short: "Accueil", icon: Gauge }, { href: "/agenda", label: "Agenda", icon: CalendarDays }, { href: "/taches", label: "Tâches", icon: CheckSquare }] },
  { title: "Portefeuille", items: [{ href: "/clients", label: "Clients", icon: Users }, { href: "/biens", label: "Biens", icon: Building2 }, { href: "/mandats", label: "Mandats", icon: ScrollText }, { href: "/visites", label: "Visites", icon: Footprints }, { href: "/transactions", label: "Transactions", icon: Handshake }] },
  { title: "Ressources", items: [{ href: "/documents", label: "Documents", icon: FileText }, { href: "/marketing", label: "Marketing", icon: Megaphone }, { href: "/statistiques", label: "Statistiques", icon: BarChart3 }] },
  { title: "Intelligence", items: [{ href: "/assistant", label: "IMMOPILOT AI", short: "Assistant", icon: Sparkles }] },
];
export const NAV_BOTTOM: NavItem[] = [{ href: "/equipe", label: "Équipe", icon: UsersRound }, { href: "/parametres", label: "Paramètres", icon: Settings }];
const all = [...NAV.flatMap((g) => g.items), ...NAV_BOTTOM];
export const TABS = ["/tableau-de-bord", "/clients", "/biens", "/agenda", "/assistant"].map((h) => all.find((i) => i.href === h)!);
export const REST = all.filter((i) => !TABS.includes(i));
export const isOn = (path: string, href: string) => path === href || path.startsWith(`${href}/`);
