"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Bell, CalendarDays, Ellipsis, Inbox, LayoutDashboard, LogOut, Plus, Users } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { CountBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { ToastProvider } from "@/components/ui/toast";
import { cn } from "@/lib/cn";
import { NewBookingProvider, useNewBooking, type NewBookingConfig } from "./new-booking";
import { LiveUpdates } from "./live-updates";
import { NAV_MAIN, NAV_MANAGE, isActive, type NavItem } from "./nav";

type Counts = { pending: number; unread: number; latestNotification: string | null };

export function AdminShell({ email, counts, bookingConfig, children }: { email: string | null; counts: Counts; bookingConfig: NewBookingConfig; children: ReactNode }) {
  return (
    <ToastProvider>
      <NewBookingProvider config={bookingConfig}>
        <LiveUpdates unread={counts.unread} latest={counts.latestNotification} />
        <Frame email={email} counts={counts}>{children}</Frame>
      </NewBookingProvider>
    </ToastProvider>
  );
}

function badgeFor(item: NavItem, counts: Counts) {
  if (item.badge === "pending") return { count: counts.pending, tone: "attention" as const };
  if (item.badge === "unread") return { count: counts.unread, tone: "neutral" as const };
  return null;
}

function Frame({ email, counts, children }: { email: string | null; counts: Counts; children: ReactNode }) {
  const pathname = usePathname();
  const { open } = useNewBooking();
  const [more, setMore] = useState(false);

  return (
    <div className="min-h-dvh lg:pl-[248px]">
      {/* ── Bureau : barre latérale ─────────────────────────────────────── */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col border-r border-line bg-canvas lg:flex">
        <Link href="/admin" className="flex items-center gap-3 px-5 pt-5 pb-5">
          <Logo size={44} />
          <span className="min-w-0">
            <span className="block text-sm font-semibold tracking-wide text-fg">MWN BARBER</span>
            <span className="block text-xs text-fg-3">Administration</span>
          </span>
        </Link>
        <div className="px-3">
          <Button variant="primary" className="w-full gap-1.5 px-3 text-[12.5px] tracking-[0.04em]" icon={<Plus className="size-4 shrink-0" aria-hidden="true" />} onClick={() => open()}>
            AJOUTER UN RENDEZ-VOUS
          </Button>
        </div>
        <nav className="mt-5 flex-1 overflow-y-auto px-3 pb-4" aria-label="Navigation principale">
          <NavList items={NAV_MAIN} pathname={pathname} counts={counts} />
          <p className="eyebrow mt-6 mb-2 px-3">Gestion</p>
          <NavList items={NAV_MANAGE} pathname={pathname} counts={counts} />
        </nav>
        <div className="border-t border-line px-3 py-3">
          {email && <p className="truncate px-3 pb-1 text-xs text-fg-3" title={email}>{email}</p>}
          <form action="/admin/deconnexion" method="post">
            <button type="submit" className="flex h-9 w-full items-center gap-3 rounded-sm px-3 text-[13px] text-fg-2 hover:bg-raised hover:text-fg">
              <LogOut className="size-4" aria-hidden="true" /> Se déconnecter
            </button>
          </form>
        </div>
      </aside>

      {/* ── Mobile : barre du haut ─────────────────────────────────────── */}
      <header className="safe-top sticky top-0 z-30 border-b border-line bg-canvas lg:hidden">
        <div className="flex h-14 items-center justify-between px-4">
          <Link href="/admin" className="flex items-center gap-2.5" aria-label="Tableau de bord">
            <Logo size={34} />
            <span className="text-[13px] font-semibold tracking-wide text-fg">MWN BARBER</span>
          </Link>
          <Link href="/admin/notifications" className="relative inline-flex size-10 items-center justify-center rounded-sm text-fg-2 hover:bg-raised" aria-label={`Notifications${counts.unread ? ` (${counts.unread} non lues)` : ""}`}>
            <Bell className="size-5" aria-hidden="true" />
            {counts.unread > 0 && <CountBadge count={counts.unread} tone="attention" className="absolute top-1 right-0.5" />}
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 pt-5 pb-[calc(104px+env(safe-area-inset-bottom))] sm:px-6 lg:px-10 lg:pt-9 lg:pb-14">{children}</main>

      {/* ── Mobile : barre d'onglets ───────────────────────────────────── */}
      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-canvas lg:hidden" aria-label="Navigation">
        <div className="mx-auto grid h-[62px] max-w-md grid-cols-5 items-stretch">
          <Tab href="/admin" label="Accueil" icon={LayoutDashboard} active={isActive(pathname, "/admin")} />
          <Tab href="/admin/reservations" label="Demandes" icon={Inbox} active={isActive(pathname, "/admin/reservations")} count={counts.pending} />
          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={() => open()}
              aria-label="Ajouter un rendez-vous"
              className="inline-flex size-12 items-center justify-center rounded-full bg-fg text-on-light active:bg-[#dcdcd8]"
            >
              <Plus className="size-[22px]" strokeWidth={2.25} aria-hidden="true" />
            </button>
          </div>
          <Tab href="/admin/calendrier" label="Agenda" icon={CalendarDays} active={isActive(pathname, "/admin/calendrier")} />
          <button
            type="button"
            onClick={() => setMore(true)}
            className={cn("flex flex-col items-center justify-center gap-1 text-[11px] font-medium", [...NAV_MANAGE, { href: "/admin/clients" }].some((i) => isActive(pathname, i.href)) ? "text-fg" : "text-fg-3")}
          >
            <Ellipsis className="size-[22px]" aria-hidden="true" />
            Plus
          </button>
        </div>
      </nav>

      <Dialog open={more} onClose={() => setMore(false)} title="Menu">
        <nav className="-mx-2" aria-label="Autres pages" onClick={(e) => { if ((e.target as HTMLElement).closest("a")) setMore(false); }}>
          <NavList items={[{ href: "/admin/clients", label: "Clients", icon: Users }, ...NAV_MANAGE]} pathname={pathname} counts={counts} large />
          <form action="/admin/deconnexion" method="post" className="mt-2 border-t border-line pt-2">
            <button type="submit" className="flex h-12 w-full items-center gap-3 rounded-sm px-3 text-[15px] text-fg-2 hover:bg-raised">
              <LogOut className="size-[18px]" aria-hidden="true" /> Se déconnecter
            </button>
          </form>
          {email && <p className="px-3 pt-1 text-xs text-fg-3">{email}</p>}
        </nav>
      </Dialog>
    </div>
  );
}

function NavList({ items, pathname, counts, large }: { items: NavItem[]; pathname: string; counts: Counts; large?: boolean }) {
  return (
    <ul className="space-y-0.5">
      {items.map((item) => {
        const active = isActive(pathname, item.href);
        const badge = badgeFor(item, counts);
        const Icon = item.icon;
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-sm px-3 transition-colors",
                large ? "h-12 text-[15px]" : "h-9 text-sm",
                active ? "bg-raised text-fg" : "text-fg-2 hover:bg-raised/60 hover:text-fg",
              )}
            >
              <Icon className={cn(large ? "size-[18px]" : "size-4", active ? "text-fg" : "text-fg-3")} strokeWidth={1.9} aria-hidden="true" />
              <span className="flex-1 truncate">{item.label}</span>
              {badge && <CountBadge count={badge.count} tone={badge.tone} />}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function Tab({ href, label, icon: Icon, active, count }: { href: string; label: string; icon: NavItem["icon"]; active: boolean; count?: number }) {
  return (
    <Link href={href} aria-current={active ? "page" : undefined} className={cn("relative flex flex-col items-center justify-center gap-1 text-[11px] font-medium", active ? "text-fg" : "text-fg-3")}>
      <span className="relative">
        <Icon className="size-[22px]" strokeWidth={active ? 2.1 : 1.8} aria-hidden="true" />
        {count ? <CountBadge count={count} tone="attention" className="absolute -top-1.5 -right-3" /> : null}
      </span>
      {label}
    </Link>
  );
}
