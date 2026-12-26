import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { initials } from "@/lib/format";
import type { Tone } from "@/lib/constants";

const TONE: Record<Tone, string> = {
  neutral: "bg-sunken text-ink-2 ring-line-2/70", brand: "bg-brand-wash text-brand-ink ring-brand-line", ok: "bg-ok-wash text-ok ring-ok-line",
  warn: "bg-warn-wash text-warn ring-warn-line", bad: "bg-bad-wash text-bad ring-bad-line",
};
export function Badge({ tone = "neutral", children, className, icon: Icon }: { tone?: Tone; children: React.ReactNode; className?: string; icon?: LucideIcon }) {
  return <span className={cn("inline-flex h-[22px] w-fit shrink-0 items-center gap-1 whitespace-nowrap rounded-[6px] px-1.5 text-xs font-medium ring-1 ring-inset", TONE[tone], className)}>{Icon && <Icon className="size-3" aria-hidden />}{children}</span>;
}

const AVATARS = ["#E0EAFF #1B4FB4", "#F4EBFF #6941C6", "#D1FADF #05603A", "#FEF0C7 #93370D", "#CFF9FE #0E7090", "#FCE7F6 #9E165F", "#E4E7EC #344054"];
export function Avatar({ name, size = 32, className }: { name: string; size?: number; className?: string }) {
  const [bg, fg] = AVATARS[[...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % AVATARS.length].split(" ");
  return <span aria-hidden className={cn("inline-grid shrink-0 place-items-center rounded-full font-semibold", className)} style={{ width: size, height: size, background: bg, color: fg, fontSize: size * 0.38 }}>{initials(name)}</span>;
}

export const Skeleton = ({ className }: { className?: string }) => <div className={cn("skeleton", className)} aria-hidden />;

export function EmptyState({ icon: Icon, title, children, action, className }: { icon: LucideIcon; title: string; children?: React.ReactNode; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-12 text-center", className)}>
      <span className="mb-4 grid size-11 place-items-center rounded-lg border bg-surface text-muted shadow-xs"><Icon className="size-5" aria-hidden /></span>
      <p className="font-medium text-ink">{title}</p>
      {children && <p className="mt-1 max-w-sm text-sm text-muted">{children}</p>}
      {action && <div className="mt-5 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}

export function PageHeader({ title, count, description, children, back }: { title: React.ReactNode; count?: number; description?: React.ReactNode; children?: React.ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
      <div className="min-w-0">
        {back && <Link href={back.href} className="mb-1 inline-block text-sm text-muted hover:text-brand-ink">← {back.label}</Link>}
        <h1 className="flex items-baseline gap-2.5 text-2xl font-semibold text-navy">{title}{count != null && <span className="num text-lg font-normal text-muted">{count.toLocaleString("fr-FR")}</span>}</h1>
        {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function Panel({ title, action, children, className, bodyClassName, icon: Icon, count }: { title?: React.ReactNode; action?: React.ReactNode; children: React.ReactNode; className?: string; bodyClassName?: string; icon?: LucideIcon; count?: number }) {
  return (
    <section className={cn("min-w-0 rounded-lg border bg-surface", className)}>
      {title && (
        <header className="flex min-h-12 items-center justify-between gap-3 border-b px-4 py-2">
          <h2 className="flex items-center gap-2 font-semibold text-navy">{Icon && <Icon className="size-4 text-muted" aria-hidden />}{title}{count != null && count > 0 && <span className="num text-sm font-normal text-muted">{count}</span>}</h2>{action}
        </header>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

/** Liste de propriétés (libellé / valeur) des fiches. Les valeurs absentes ne sont pas affichées, sauf demande. */
export function Facts({ items, className, cols = 2 }: { items: [string, React.ReactNode][]; className?: string; cols?: 1 | 2 | 3 }) {
  const shown = items.filter(([, v]) => v != null && v !== "" && v !== "—");
  if (!shown.length) return <p className={cn("text-sm text-muted", className)}>Rien de renseigné pour l’instant.</p>;
  return (
    <dl className={cn("grid gap-x-6 gap-y-3.5", cols === 2 && "sm:grid-cols-2", cols === 3 && "grid-cols-2 lg:grid-cols-3", className)}>
      {shown.map(([k, v]) => <div key={k} className="min-w-0"><dt className="text-xs text-muted">{k}</dt><dd className="mt-0.5 break-words text-ink">{v}</dd></div>)}
    </dl>
  );
}

export const Kbd = ({ children }: { children: React.ReactNode }) => <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded border bg-canvas px-1 font-sans text-[11px] font-medium text-muted">{children}</kbd>;

export function DpeBadge({ value, kind = "DPE" }: { value: string | null; kind?: "DPE" | "GES" }) {
  if (!value) return null;
  const c: Record<string, string> = kind === "DPE"
    ? { A: "#00A06D #fff", B: "#52B153 #101828", C: "#A5CC74 #101828", D: "#F4E70F #101828", E: "#F0B40F #101828", F: "#EB8235 #101828", G: "#D7221F #fff", NC: "#E4E7EC #344054" }
    : { A: "#A3DBF8 #101828", B: "#8CB4D3 #101828", C: "#7792B1 #101828", D: "#606F8F #fff", E: "#4D5271 #fff", F: "#393551 #fff", G: "#281B35 #fff", NC: "#E4E7EC #344054" };
  const [bg, fg] = c[value].split(" ");
  return <span className="inline-flex items-center gap-1.5 text-sm text-ink-2"><span className="inline-grid h-5 min-w-5 place-items-center rounded px-1 text-xs font-bold" style={{ background: bg, color: fg }}>{value}</span>{kind}</span>;
}
