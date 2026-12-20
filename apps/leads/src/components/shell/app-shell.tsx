"use client";
import { Bell, ChevronDown, LogOut, Menu, Plus, Search, Settings, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/misc";
import { Dialog, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger, Popover, PopoverContent, PopoverTrigger, SheetContent } from "@/components/ui/overlays";
import { cn, formatDateTime } from "@/lib/utils";
import { CommandPalette } from "./command-palette";
import { TITLES } from "./nav";
import { Logo, NavLinks, Sidebar } from "./sidebar";

export type ShellNotification = { id: string; title: string; company: string; prospectId: string; companyId: string; dueAt: string; overdue: boolean };

export function AppShell({ email, initialCollapsed, followupCount, notifications, children }: { email: string | null; initialCollapsed: boolean; followupCount: number; notifications: ShellNotification[]; children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(initialCollapsed);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const title = TITLES.find(([re]) => re.test(pathname))?.[1] ?? "";

  const toggle = useCallback(() => {
    setCollapsed((c) => {
      document.cookie = `wl_sidebar=${c ? "0" : "1"}; path=/; max-age=31536000; samesite=lax`;
      return !c;
    });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
      if ((e.metaKey || e.ctrlKey) && e.key === "\\") {
        e.preventDefault();
        toggle();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggle]);

  return (
    <div className="flex min-h-dvh">
      <Sidebar collapsed={collapsed} onToggle={toggle} counts={{ followups: followupCount }} />
      <Dialog open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent title="Navigation">
          <div className="flex h-14 items-center border-b border-line px-4">
            <Logo />
          </div>
          <div className="flex-1 overflow-y-auto px-2 py-4">
            <NavLinks counts={{ followups: followupCount }} onNavigate={() => setMobileOpen(false)} />
          </div>
        </SheetContent>
      </Dialog>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-canvas/85 px-3 backdrop-blur-md sm:px-5">
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Ouvrir la navigation">
            <Menu />
          </Button>
          <h1 className="truncate text-[15px] font-semibold text-fg">{title}</h1>
          <div className="ml-auto flex items-center gap-1.5">
            <button
              onClick={() => setPaletteOpen(true)}
              className="hidden h-8 w-64 items-center gap-2 rounded-md border border-line-strong bg-surface px-2.5 text-[13px] text-subtle transition-colors hover:border-line-strong hover:text-muted md:flex"
            >
              <Search className="size-4" />
              <span className="flex-1 text-left">Rechercher…</span>
              <Kbd>⌘K</Kbd>
            </button>
            <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setPaletteOpen(true)} aria-label="Rechercher">
              <Search />
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="primary" size="md" className="hidden sm:inline-flex">
                  <Plus /> Nouveau
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onSelect={() => router.push("/search")}>Nouvelle recherche</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => router.push("/lists?nouvelle=1")}>Nouvelle liste</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => router.push("/follow-ups?nouvelle=1")}>Nouvelle relance</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => router.push("/ai-assistant")}>Demander à l&apos;assistant IA</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" className="relative" aria-label="Notifications">
                  <Bell />
                  {notifications.length > 0 && <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-danger ring-2 ring-canvas" />}
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-80 p-0">
                <div className="border-b border-line px-3 py-2.5 text-[13px] font-semibold">Relances à traiter</div>
                {notifications.length === 0 ? (
                  <p className="px-3 py-6 text-center text-[13px] text-subtle">Aucune relance en retard ou prévue aujourd&apos;hui.</p>
                ) : (
                  <ul className="max-h-80 overflow-y-auto py-1">
                    {notifications.map((n) => (
                      <li key={n.id}>
                        <Link href={`/prospects/${n.companyId}?onglet=commercial`} className="block px-3 py-2 hover:bg-hover">
                          <p className="truncate text-[13px] text-fg">{n.title}</p>
                          <p className="truncate text-xs text-subtle">
                            {n.company} · <span className={cn(n.overdue && "text-danger-soft")}>{n.overdue ? "En retard · " : ""}{formatDateTime(n.dueAt)}</span>
                          </p>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
                <Link href="/follow-ups" className="block border-t border-line px-3 py-2 text-center text-xs text-primary-soft hover:bg-hover">
                  Voir toutes les relances
                </Link>
              </PopoverContent>
            </Popover>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex h-8 items-center gap-1.5 rounded-md px-1.5 hover:bg-hover" aria-label="Profil">
                  <span className="flex size-6 items-center justify-center rounded-full bg-primary-wash text-[11px] font-semibold uppercase text-primary-soft">{(email ?? "?").slice(0, 1)}</span>
                  <ChevronDown className="size-3.5 text-subtle" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-60">
                <DropdownMenuLabel className="normal-case tracking-normal">
                  <span className="block truncate text-[13px] text-fg">{email}</span>
                  <span className="mt-0.5 flex items-center gap-1 text-[11px] text-subtle">
                    <ShieldCheck className="size-3" /> Administrateur
                  </span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => router.push("/settings")}>
                  <Settings /> Paramètres
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <form action="/auth/signout" method="post">
                  <DropdownMenuItem asChild>
                    <button type="submit" className="w-full">
                      <LogOut /> Se déconnecter
                    </button>
                  </DropdownMenuItem>
                </form>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <main className="min-w-0 flex-1">{children}</main>
      </div>
      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
    </div>
  );
}
