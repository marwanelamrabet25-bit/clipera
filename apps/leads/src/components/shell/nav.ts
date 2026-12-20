import { Activity, BellRing, CalendarDays, ChartColumn, History, LayoutDashboard, ListChecks, Search, Settings, Sparkles, SquareKanban, Star, Users, type LucideIcon } from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon; badge?: "followups" };
export type NavSection = { title: string; items: NavItem[] };

export const NAV: NavSection[] = [
  {
    title: "Workspace",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/search", label: "Recherche", icon: Search },
      { href: "/prospects", label: "Prospects", icon: Users },
      { href: "/lists", label: "Mes listes", icon: ListChecks },
    ],
  },
  {
    title: "Sales",
    items: [
      { href: "/pipeline", label: "Pipeline", icon: SquareKanban },
      { href: "/follow-ups", label: "Relances", icon: BellRing, badge: "followups" },
      { href: "/calendar", label: "Calendrier", icon: CalendarDays },
      { href: "/activities", label: "Activités", icon: Activity },
    ],
  },
  {
    title: "Intelligence",
    items: [
      { href: "/ai-assistant", label: "Assistant IA", icon: Sparkles },
      { href: "/analytics", label: "Analyses", icon: ChartColumn },
      { href: "/research-history", label: "Historique", icon: History },
    ],
  },
  {
    title: "Personal",
    items: [
      { href: "/favorites", label: "Favoris", icon: Star },
      { href: "/settings", label: "Paramètres", icon: Settings },
    ],
  },
];

export const TITLES: Array<[RegExp, string]> = [
  [/^\/dashboard/, "Dashboard"],
  [/^\/search/, "Recherche"],
  [/^\/prospects\/[^/]+/, "Fiche entreprise"],
  [/^\/prospects/, "Prospects"],
  [/^\/lists\/[^/]+/, "Liste"],
  [/^\/lists/, "Mes listes"],
  [/^\/pipeline/, "Pipeline"],
  [/^\/follow-ups/, "Relances"],
  [/^\/calendar/, "Calendrier"],
  [/^\/activities/, "Activités"],
  [/^\/ai-assistant/, "Assistant IA"],
  [/^\/analytics/, "Analyses"],
  [/^\/research-history/, "Historique des recherches"],
  [/^\/favorites/, "Favoris"],
  [/^\/settings/, "Paramètres"],
];
