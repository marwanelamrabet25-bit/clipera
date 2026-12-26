"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Building2, CalendarPlus, Calculator, CheckSquare, ChevronsLeft, ChevronsUpDown, Footprints, Handshake, LogOut, Menu as MenuIcon, NotebookPen, Plus, ScrollText, Search, Settings, Sparkles, UserPlus, Check } from "lucide-react";
import { Toaster, toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "../ui/button";
import { Avatar, Kbd } from "../ui/misc";
import { ConfirmProvider, useConfirm, Menu, Sheet, Tip, TipProvider, type MenuItem } from "../ui/overlay";
import { AppProvider, useApp, type AppData } from "../app-context";
import { FormsProvider, useForms } from "../forms";
import { Logo, Mark } from "./logo";
import { NAV, NAV_BOTTOM, REST, TABS, isOn, type NavItem } from "./nav";
import { CommandPalette } from "./command";
import { Bell } from "./bell";
import { AssistantPanel } from "../assistant/panel";
import { signOut, switchOrganization } from "@/lib/actions/account";
import { ROLE } from "@/lib/constants";
import { OfflineSync } from "./offline";
import { clearDrafts, readDrafts } from "@/lib/drafts";

type Ui = { openSearch: () => void; openActions: () => void; openAssistant: (prompt?: string, voice?: boolean) => void };
const UiCtx = createContext<Ui>({ openSearch: () => {}, openActions: () => {}, openAssistant: () => {} });
export const useUi = () => useContext(UiCtx);

export function useQuickActions(): Exclude<MenuItem, "sep" | { heading: string }>[] {
  const { create } = useForms(); const { caps } = useApp();
  return [
    { label: "Nouveau client", icon: UserPlus, onSelect: () => create("contact") },
    ...(caps.metier ? [{ label: "Nouveau bien", icon: Building2, onSelect: () => create("property") }] : []),
    { label: "Nouvelle visite", icon: Footprints, onSelect: () => create("appointment", { type: "visite" }, { title: "Nouvelle visite" }) },
    { label: "Nouveau rendez-vous", icon: CalendarPlus, onSelect: () => create("appointment") },
    { label: "Nouvelle tâche", icon: CheckSquare, onSelect: () => create("task") },
    { label: "Consigner un échange", icon: NotebookPen, onSelect: () => create("communication") },
    ...(caps.metier ? [{ label: "Nouvelle estimation", icon: Calculator, href: "/estimations/nouvelle" }, { label: "Nouveau mandat", icon: ScrollText, onSelect: () => create("mandate") }, { label: "Nouveau dossier", icon: Handshake, onSelect: () => create("transaction") }] : []),
  ];
}

export function Shell({ app, collapsed: init, children }: { app: AppData; collapsed: boolean; children: React.ReactNode }) {
  return <AppProvider value={app}><TipProvider><ConfirmProvider><FormsProvider><Frame init={init}>{children}</Frame></FormsProvider></ConfirmProvider></TipProvider>
    <Toaster position="top-center" offset={16} toastOptions={{ classNames: { toast: "!rounded-lg !border-0 !shadow-pop !text-base !font-sans !text-ink", description: "!text-muted", actionButton: "!bg-brand-wash !text-brand-ink" } }} /></AppProvider>;
}

function Frame({ init, children }: { init: boolean; children: React.ReactNode }) {
  const path = usePathname(); const [mini, setMini] = useState(init); const [palette, setPalette] = useState<null | "search" | "actions">(null);
  const [assist, setAssist] = useState<{ open: boolean; prompt?: string; voice?: boolean; n: number }>({ open: false, n: 0 }); const [more, setMore] = useState(false);
  const toggle = () => setMini((m) => { document.cookie = `nav=${m ? "1" : "0"};path=/;max-age=31536000;samesite=lax`; return !m; });
  const openAssistant = useCallback((prompt?: string, voice?: boolean) => setAssist((a) => ({ open: true, prompt, voice, n: a.n + 1 })), []);
  const ui = useMemo<Ui>(() => ({ openSearch: () => setPalette("search"), openActions: () => setPalette("actions"), openAssistant }), [openAssistant]);
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey) return; const k = e.key.toLowerCase(); if (k === "k") { e.preventDefault(); setPalette((p) => (p === "search" ? null : "search")); } if (k === "j") { e.preventDefault(); setPalette((p) => (p === "actions" ? null : "actions")); } };
    window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h);
  }, []);
  const field = /\/terrain$/.test(path); const onAssistant = isOn(path, "/assistant");
  return (
    <UiCtx.Provider value={ui}>
      <a href="#contenu" className="sr-only z-[70] rounded-md bg-navy px-3 py-2 text-white focus:not-sr-only focus:fixed focus:left-3 focus:top-3">Aller au contenu</a>
      <div className="flex min-h-dvh">
        <aside className={cn("no-print sticky top-0 hidden h-dvh shrink-0 flex-col border-r bg-canvas transition-[width] duration-200 ease-out md:flex", mini ? "w-16" : "w-60")}>
          <div className={cn("flex h-14 items-center", mini ? "justify-center" : "justify-between pl-4 pr-2")}>
            <Link href="/tableau-de-bord" aria-label="IMMOPILOT, tableau de bord">{mini ? <Mark /> : <Logo />}</Link>
            {!mini && <Tip label="Réduire le menu"><Button variant="ghost" size="iconSm" aria-label="Réduire le menu" onClick={toggle}><ChevronsLeft /></Button></Tip>}
          </div>
          <OrgSwitch mini={mini} />
          <nav aria-label="Navigation principale" className="scroll-soft flex-1 space-y-4 overflow-y-auto px-2 py-3">
            {NAV.map((g, i) => <div key={i}>{g.title && !mini && <p className="px-2.5 pb-1 text-xs text-muted">{g.title}</p>}{g.title && mini && <div className="mx-2 mb-2 border-t" />}<ul className="space-y-0.5">{g.items.map((it) => <SideLink key={it.href} it={it} on={isOn(path, it.href)} mini={mini} />)}</ul></div>)}
          </nav>
          <div className="border-t px-2 py-2"><ul className="space-y-0.5">{NAV_BOTTOM.map((it) => <SideLink key={it.href} it={it} on={isOn(path, it.href)} mini={mini} />)}</ul>
            {mini && <Tip label="Agrandir le menu" side="right"><Button variant="ghost" className="mt-1 w-full px-0" aria-label="Agrandir le menu" onClick={toggle}><ChevronsLeft className="rotate-180" /></Button></Tip>}</div>
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          {!field && <Topbar onMore={() => setMore(true)} />}
          <main id="contenu" className={cn("mx-auto w-full min-w-0 max-w-[1480px] flex-1", field ? "" : onAssistant ? "md:px-6" : "px-4 pb-28 pt-4 md:px-6 md:pb-12 md:pt-5 lg:px-8")}>{children}</main>
        </div>
      </div>
      {!field && <nav aria-label="Navigation mobile" className="no-print safe-b fixed inset-x-0 bottom-0 z-30 border-t bg-surface/95 backdrop-blur md:hidden"><ul className="grid grid-cols-5">{TABS.map((it) => { const on = isOn(path, it.href); return <li key={it.href}><Link href={it.href} aria-current={on ? "page" : undefined} className={cn("flex h-14 flex-col items-center justify-center gap-0.5 text-[11px]", on ? "font-medium text-brand-ink" : "text-muted")}><it.icon className="size-[22px]" strokeWidth={on ? 2.2 : 1.8} aria-hidden />{it.short ?? it.label}</Link></li>; })}</ul></nav>}
      <Sheet open={more} onOpenChange={setMore} title="Menu"><MobileMenu close={() => setMore(false)} path={path} /></Sheet>
      <CommandPalette mode={palette} onClose={() => setPalette(null)} />
      <AssistantPanel state={assist} onClose={() => setAssist((a) => ({ ...a, open: false }))} />
      <OfflineSync />
    </UiCtx.Provider>
  );
}

function SideLink({ it, on, mini }: { it: NavItem; on: boolean; mini: boolean }) {
  const a = <Link href={it.href} aria-current={on ? "page" : undefined} aria-label={mini ? it.label : undefined} className={cn("group flex h-8 items-center gap-2.5 rounded-md text-base transition-colors", mini ? "justify-center" : "px-2.5", on ? "bg-surface font-medium text-navy shadow-[0_0_0_1px_var(--color-line),0_1px_2px_rgb(16_24_40/0.05)]" : "text-ink-2 hover:bg-[#eceff4] hover:text-ink")}><it.icon className={cn("size-4 shrink-0", on ? "text-brand" : "text-muted group-hover:text-ink-2")} aria-hidden />{!mini && it.label}</Link>;
  return <li>{mini ? <Tip label={it.label} side="right">{a}</Tip> : a}</li>;
}

/** Déconnexion : rien de personnel ne reste sur l'appareil, et on prévient si un compte rendu n'est pas parti. */
function useSignOut() {
  const confirm = useConfirm();
  return async () => { const n = Object.keys(readDrafts()).length; if (n && !(await confirm({ title: "Des notes ne sont pas synchronisées", body: "Des comptes rendus de visite existent seulement sur cet appareil. Ils seront perdus si vous vous déconnectez maintenant.", confirm: "Se déconnecter quand même", danger: true }))) return; clearDrafts(); await signOut(); };
}

function OrgSwitch({ mini }: { mini: boolean }) {
  const app = useApp();
  const go = async (id: string) => { if (id === app.org) return; const r = await switchOrganization(id); if (r.ok) window.location.assign("/tableau-de-bord"); else toast.error(r.error); };
  return (
    <div className={cn("px-2", mini && "flex justify-center")}>
      <Menu align="start" className="w-64" items={[{ heading: "Vos espaces" }, ...app.memberships.map((m) => ({ label: m.name, icon: m.id === app.org ? Check : Building2, hint: ROLE[m.role], onSelect: () => go(m.id) })), "sep", { label: "Créer un espace", icon: Plus, href: "/espace" }]}
        trigger={<button type="button" aria-label={`Espace de travail : ${app.orgName}`} className={cn("flex items-center gap-2 rounded-md text-left transition-colors hover:bg-[#eceff4]", mini ? "p-1.5" : "w-full px-2.5 py-1.5")}><span className="grid size-6 shrink-0 place-items-center rounded-[5px] bg-brand-wash text-xs font-semibold text-brand-ink">{app.orgName[0]?.toUpperCase()}</span>{!mini && <><span className="min-w-0 flex-1 truncate text-sm font-medium">{app.orgName}</span><ChevronsUpDown className="size-3.5 text-muted" /></>}</button>} />
    </div>
  );
}

function Topbar({ onMore }: { onMore: () => void }) {
  const { openSearch, openAssistant } = useUi(); const app = useApp(); const actions = useQuickActions(); const path = usePathname(); const leave = useSignOut();
  return (
    <header className="no-print sticky top-0 z-20 flex h-14 items-center gap-2 border-b bg-surface/90 px-4 backdrop-blur md:px-6 lg:px-8">
      <Link href="/tableau-de-bord" className="md:hidden" aria-label="Accueil"><Mark /></Link>
      <button type="button" onClick={openSearch} className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-md border border-line-2 bg-canvas px-3 text-left text-base text-muted transition-colors hover:border-[#c3c9d3] max-md:h-10 md:max-w-md"><Search className="size-4 shrink-0" aria-hidden /><span className="flex-1 truncate">Rechercher<span className="max-lg:hidden"> un client, un bien, un dossier</span></span><span className="hidden gap-1 md:flex"><Kbd>Ctrl</Kbd><Kbd>K</Kbd></span></button>
      <div className="ml-auto flex items-center gap-1 md:gap-1.5">
        <Menu items={actions} trigger={<Button variant="primary" className="max-md:size-10 max-md:p-0" aria-label="Créer"><Plus /><span className="max-md:hidden">Créer</span></Button>} />
        {!isOn(path, "/assistant") && <Tip label="Assistant"><Button className="max-md:hidden" onClick={() => openAssistant()}><Sparkles className="text-brand" />Assistant</Button></Tip>}
        <Bell />
        <Button variant="ghost" size="icon" className="md:hidden" aria-label="Menu" onClick={onMore}><MenuIcon /></Button>
        <span className="max-md:hidden"><Menu className="w-60" trigger={<button type="button" aria-label="Mon compte" className="rounded-full"><Avatar name={app.fullName} size={32} /></button>} items={[{ heading: `${app.fullName} · ${ROLE[app.role]}` }, { label: "Mon profil", icon: Settings, href: "/parametres" }, "sep", { label: "Se déconnecter", icon: LogOut, onSelect: () => void leave() }]} /></span>
      </div>
    </header>
  );
}

function MobileMenu({ close, path }: { close: () => void; path: string }) {
  const app = useApp(); const leave = useSignOut();
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3"><Avatar name={app.fullName} size={44} /><div className="min-w-0"><p className="truncate font-medium">{app.fullName}</p><p className="truncate text-sm text-muted">{app.orgName} · {ROLE[app.role]}</p></div></div>
      <ul className="grid grid-cols-2 gap-2">{REST.map((it) => <li key={it.href}><Link href={it.href} onClick={close} className={cn("flex h-12 items-center gap-2.5 rounded-md border px-3", isOn(path, it.href) ? "border-brand-line bg-brand-wash font-medium text-brand-ink" : "bg-surface")}><it.icon className="size-[18px] text-muted" aria-hidden />{it.label}</Link></li>)}</ul>
      {app.memberships.length > 1 && <div><p className="mb-2 text-sm text-muted">Vos espaces</p><OrgSwitch mini={false} /></div>}
      <Button className="w-full" onClick={() => void leave()}><LogOut />Se déconnecter</Button>
    </div>
  );
}
