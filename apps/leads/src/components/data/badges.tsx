import { Ban, CircleCheck, CircleDashed, CircleHelp, CircleX, Globe, GlobeLock } from "lucide-react";
import { Badge, STATUS_DOT, STATUS_TONE } from "@/components/ui/misc";
import { Tooltip } from "@/components/ui/overlays";
import { cn } from "@/lib/utils";

export function StatusBadge({ label, color, className }: { label: string | null | undefined; color?: string | null; className?: string }) {
  if (!label) return <Badge tone="outline" className={className}>Non suivi</Badge>;
  return (
    <Badge tone={STATUS_TONE[color ?? "slate"] ?? "neutral"} className={className}>
      <span className={cn("size-1.5 rounded-full", STATUS_DOT[color ?? "slate"])} />
      {label}
    </Badge>
  );
}

export function ScoreBadge({ score, className }: { score: number | null | undefined; className?: string }) {
  if (score == null) return <span className={cn("text-xs text-subtle", className)}>—</span>;
  const tone = score >= 65 ? "bg-success-wash text-success-soft" : score >= 40 ? "bg-warning-wash text-warning-soft" : "bg-neutral-wash text-muted";
  return <span className={cn("tabular inline-flex h-5 min-w-8 items-center justify-center rounded-md px-1.5 text-[11px] font-semibold", tone, className)}>{score}</span>;
}

const WEBSITE: Record<string, { label: string; hint: string; tone: "green" | "orange" | "red" | "neutral" | "blue"; icon: React.ReactNode }> = {
  reachable: { label: "Site accessible", hint: "Site vérifié et accessible lors de la dernière analyse.", tone: "green", icon: <Globe /> },
  found: { label: "Site trouvé", hint: "Site mentionné par une source, pas encore analysé.", tone: "blue", icon: <Globe /> },
  unreachable: { label: "Site inaccessible", hint: "Site mentionné mais inaccessible lors de la dernière analyse (peut être temporaire).", tone: "orange", icon: <GlobeLock /> },
  none_found: { label: "Non trouvé", hint: "Aucun site mentionné dans les sources consultées. Ce n'est pas une preuve d'absence.", tone: "red", icon: <CircleX /> },
  unknown: { label: "Inconnu", hint: "Présence web non déterminée (le registre SIRENE ne recense pas les sites).", tone: "neutral", icon: <CircleHelp /> },
};

export function WebsiteBadge({ status }: { status: string | null | undefined }) {
  const w = WEBSITE[status ?? "unknown"] ?? WEBSITE.unknown!;
  return (
    <Tooltip content={w.hint}>
      <Badge tone={w.tone}>
        {w.icon}
        {w.label}
      </Badge>
    </Tooltip>
  );
}

export function websiteLabel(status: string | null | undefined): string {
  return (WEBSITE[status ?? "unknown"] ?? WEBSITE.unknown!).label;
}

/** Valeur d'un champ avec distinction explicite Non trouvé / Inconnu / Non vérifié. */
export function DataValue({ value, state, className }: { value?: React.ReactNode; state?: "not_found" | "unknown" | "unverified" | "invalid"; className?: string }) {
  if (value != null && value !== "" && !state) return <span className={className}>{value}</span>;
  const map = {
    not_found: { label: "Non trouvé", icon: <CircleDashed /> },
    unknown: { label: "Inconnu", icon: <CircleHelp /> },
    unverified: { label: "Non vérifié", icon: <CircleDashed /> },
    invalid: { label: "Invalide", icon: <Ban /> },
  } as const;
  const m = map[state ?? "not_found"];
  return (
    <span className={cn("inline-flex items-center gap-1 text-subtle [&_svg]:size-3.5", className)}>
      {value != null && value !== "" ? <span className="text-fg">{value}</span> : null}
      {m.icon}
      <span className="text-xs">{m.label}</span>
    </span>
  );
}

export function VerifiedMark({ verified }: { verified: boolean }) {
  return verified ? <CircleCheck className="size-3.5 text-success-soft" aria-label="Vérifié" /> : null;
}

export const PROVIDER_LABEL: Record<string, string> = { sirene: "SIRENE", osm: "OpenStreetMap", website: "Site officiel", manual: "Saisie manuelle", insee: "INSEE", web_search: "Recherche web (IA)" };
export const CONFIDENCE_LABEL: Record<string, string> = { high: "Confiance élevée", medium: "Confiance moyenne", low: "Confiance faible" };
