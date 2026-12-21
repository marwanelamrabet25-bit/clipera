import {
  BarChart3, Bell, CalendarDays, CalendarSync, Clock, Inbox, LayoutDashboard, Scissors, Settings, Users, type LucideIcon,
} from "lucide-react";

export type NavItem = { href: string; label: string; short?: string; icon: LucideIcon; badge?: "pending" | "unread" };

export const NAV_MAIN: NavItem[] = [
  { href: "/admin", label: "Tableau de bord", short: "Accueil", icon: LayoutDashboard },
  { href: "/admin/reservations", label: "Réservations", short: "Demandes", icon: Inbox, badge: "pending" },
  { href: "/admin/calendrier", label: "Calendrier", short: "Agenda", icon: CalendarDays },
  { href: "/admin/clients", label: "Clients", icon: Users },
];

export const NAV_MANAGE: NavItem[] = [
  { href: "/admin/disponibilites", label: "Disponibilités", icon: Clock },
  { href: "/admin/prestations", label: "Prestations et tarifs", icon: Scissors },
  { href: "/admin/notifications", label: "Notifications", icon: Bell, badge: "unread" },
  { href: "/admin/statistiques", label: "Statistiques", icon: BarChart3 },
  { href: "/admin/connexions", label: "Calendriers connectés", icon: CalendarSync },
  { href: "/admin/parametres", label: "Paramètres", icon: Settings },
];

export function isActive(pathname: string, href: string): boolean {
  return href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`);
}
