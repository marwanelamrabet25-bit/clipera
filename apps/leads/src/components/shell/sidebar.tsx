"use client";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Tooltip } from "@/components/ui/overlays";
import { APP_VERSION } from "@/lib/env";
import { cn } from "@/lib/utils";
import { NAV } from "./nav";

export function Logo({ collapsed }: { collapsed?: boolean }) {
  return (
    <Link href="/dashboard" className="flex min-w-0 items-center gap-2.5">
      <svg viewBox="0 0 32 32" className="size-7 shrink-0" aria-hidden>
        <rect width="32" height="32" rx="8" fill="#131824" stroke="rgb(148 163 184 / 0.18)" />
        <path d="M7 10l4 12 5-9 5 9 4-12" fill="none" stroke="#3b82f6" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {!collapsed && (
        <span className="min-w-0 leading-tight">
          <span className="block text-[13px] font-semibold tracking-wide text-fg">WEB LEADS</span>
          <span className="block text-[10px] text-subtle">v{APP_VERSION}</span>
        </span>
      )}
    </Link>
  );
}

export function NavLinks({ collapsed, counts, onNavigate }: { collapsed?: boolean; counts: { followups: number }; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-5">
      {NAV.map((section) => (
        <div key={section.title}>
          {!collapsed ? <p className="mb-1 px-2.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-subtle">{section.title}</p> : <div className="mx-2.5 mb-2 h-px bg-line" />}
          <ul className="grid gap-0.5">
            {section.items.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              const count = item.badge === "followups" ? counts.followups : 0;
              const link = (
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group relative flex h-8 items-center gap-2.5 rounded-md px-2.5 text-[13px] transition-colors",
                    active ? "bg-overlay text-fg" : "text-muted hover:bg-hover hover:text-fg",
                    collapsed && "justify-center px-0",
                  )}
                >
                  {active && <span className="absolute inset-y-1.5 left-0 w-0.5 rounded-full bg-primary" />}
                  <item.icon className={cn("size-4 shrink-0", active ? "text-primary-soft" : "text-subtle group-hover:text-muted")} />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                  {count > 0 && (
                    <span className={cn("tabular rounded-full bg-danger/90 px-1.5 text-[10px] font-semibold leading-4 text-white", collapsed ? "absolute right-1 top-0.5" : "ml-auto")}>
                      {count > 99 ? "99+" : count}
                    </span>
                  )}
                </Link>
              );
              return <li key={item.href}>{collapsed ? <Tooltip content={item.label} side="right">{link}</Tooltip> : link}</li>;
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function Sidebar({ collapsed, onToggle, counts }: { collapsed: boolean; onToggle: () => void; counts: { followups: number } }) {
  return (
    <aside className={cn("sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-line bg-surface transition-[width] duration-200 lg:flex", collapsed ? "w-[60px]" : "w-[232px]")}>
      <div className={cn("flex h-14 items-center border-b border-line", collapsed ? "justify-center px-2" : "justify-between px-3.5")}>
        <Logo collapsed={collapsed} />
        {!collapsed && (
          <button onClick={onToggle} className="rounded-md p-1.5 text-subtle hover:bg-hover hover:text-fg" aria-label="Réduire la barre latérale">
            <PanelLeftClose className="size-4" />
          </button>
        )}
      </div>
      <div className="flex-1 overflow-y-auto px-2 py-4">
        <NavLinks collapsed={collapsed} counts={counts} />
      </div>
      {collapsed && (
        <div className="border-t border-line p-2">
          <Tooltip content="Déplier" side="right">
            <button onClick={onToggle} className="flex h-8 w-full items-center justify-center rounded-md text-subtle hover:bg-hover hover:text-fg" aria-label="Déplier la barre latérale">
              <PanelLeftOpen className="size-4" />
            </button>
          </Tooltip>
        </div>
      )}
    </aside>
  );
}
