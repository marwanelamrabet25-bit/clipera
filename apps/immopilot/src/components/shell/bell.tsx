"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { BellIcon } from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Popover } from "../ui/overlay";
import { Button } from "../ui/button";
import { getNotifications, markNotificationsRead } from "@/lib/actions/account";
import { ago } from "@/lib/format";
import { cn } from "@/lib/utils";

type N = Awaited<ReturnType<typeof getNotifications>>;
export function Bell() {
  const [d, setD] = useState<N>({ unread: 0, items: [] }); const [open, setOpen] = useState(false); const seen = useRef<Set<string> | null>(null); const router = useRouter();
  const load = useCallback(async () => {
    if (document.visibilityState === "hidden") return;
    try {
      const r = await getNotifications(); setD(r);
      // Seuls les rappels de rendez-vous interrompent ; le reste attend dans la cloche.
      const fresh = seen.current ? r.items.filter((n) => !n.read_at && !seen.current!.has(n.id)) : [];
      seen.current = new Set(r.items.map((n) => n.id));
      fresh.filter((n) => n.type === "rappel").forEach((n) => toast(n.title, { description: n.body, duration: 12_000, action: n.link ? { label: "Ouvrir", onClick: () => router.push(n.link!) } : undefined }));
    } catch { /* hors ligne : nouvel essai au prochain passage */ }
  }, [router]);
  useEffect(() => { const first = setTimeout(load, 300); const t = setInterval(load, 60_000); document.addEventListener("visibilitychange", load); return () => { clearTimeout(first); clearInterval(t); document.removeEventListener("visibilitychange", load); }; }, [load]);
  const readAll = async () => { setD((x) => ({ unread: 0, items: x.items.map((i) => ({ ...i, read_at: i.read_at ?? new Date().toISOString() })) })); await markNotificationsRead(); };
  return (
    <Popover open={open} onOpenChange={setOpen} align="end" className="w-[min(380px,calc(100vw-1rem))] p-0" trigger={<Button variant="ghost" size="icon" className="relative" aria-label={d.unread ? `Notifications, ${d.unread} non lues` : "Notifications"}><BellIcon />{d.unread > 0 && <span className="num absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-bad-solid px-1 text-[10px] font-semibold text-white">{Math.min(d.unread, 99)}</span>}</Button>}>
      <div className="flex h-12 items-center justify-between border-b px-4"><p className="font-semibold">Notifications</p>{d.unread > 0 && <Button variant="ghost" size="sm" onClick={readAll}>Tout marquer comme lu</Button>}</div>
      <ul className="scroll-soft max-h-[60vh] divide-y overflow-y-auto">
        {d.items.map((n) => <li key={n.id}><Link href={n.link ?? "#"} onClick={() => { setOpen(false); if (!n.read_at) { setD((x) => ({ unread: x.unread - 1, items: x.items.map((i) => (i.id === n.id ? { ...i, read_at: "1" } : i)) })); void markNotificationsRead(n.id); } }} className="flex gap-3 px-4 py-3 hover:bg-canvas"><span className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.read_at ? "bg-transparent" : "bg-brand")} /><span className="min-w-0"><span className="block">{n.title}</span>{n.body && <span className="block text-sm text-muted">{n.body}</span>}<span className="mt-0.5 block text-xs text-muted" suppressHydrationWarning>{ago(n.created_at)}</span></span></Link></li>)}
        {!d.items.length && <li className="px-4 py-10 text-center text-sm text-muted">Rien à signaler. Les rappels de rendez-vous et les tâches qu’on vous confie apparaîtront ici.</li>}
      </ul>
    </Popover>
  );
}
