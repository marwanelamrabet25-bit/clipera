import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Maquettes filaires dessinées en code : sites, téléphones, publications et formats vidéo.
 * Ce sont des schémas (blocs, grille, orbite), sans nom d'entreprise ni faux contenu :
 * ils illustrent une structure, jamais une réalisation. Toutes les dimensions sont en `cqw`
 * (largeur du conteneur), pour que le dessin garde ses proportions à toutes les tailles.
 */

type Theme = { bg: string; surface: string; fg: string; muted: string; line: string; accent: string; onAccent: string };

export const wireThemes = {
  night: {
    bg: "#0B0E14",
    surface: "#141923",
    fg: "rgba(247,249,252,0.9)",
    muted: "rgba(183,192,206,0.26)",
    line: "rgba(247,249,252,0.07)",
    accent: "#087BFF",
    onAccent: "#050608",
  },
  paper: {
    bg: "#F7F9FC",
    surface: "#E8EDF4",
    fg: "#0B0E14",
    muted: "rgba(5,6,8,0.16)",
    line: "rgba(5,6,8,0.07)",
    accent: "#064FCB",
    onAccent: "#F7F9FC",
  },
  sage: {
    bg: "#1E2B23",
    surface: "#27382E",
    fg: "#F2EADC",
    muted: "rgba(242,234,220,0.26)",
    line: "rgba(242,234,220,0.08)",
    accent: "#C2603A",
    onAccent: "#F2EADC",
  },
  sand: {
    bg: "#ECE7DF",
    surface: "#DDD4C6",
    fg: "#1C1B19",
    muted: "rgba(28,27,25,0.18)",
    line: "rgba(28,27,25,0.07)",
    accent: "#A8743F",
    onAccent: "#F6F2EC",
  },
  blush: {
    bg: "#F4ECE7",
    surface: "#E8D8CF",
    fg: "#2B2326",
    muted: "rgba(43,35,38,0.17)",
    line: "rgba(43,35,38,0.07)",
    accent: "#9A6B56",
    onAccent: "#F4ECE7",
  },
} satisfies Record<string, Theme>;

export type WireThemeName = keyof typeof wireThemes;

const u = (n: number) => `${n}cqw`;

/** Barre de texte / bloc plein. */
function B({ w, h = 0.9, c, r, style, className }: { w: number | string; h?: number; c: string; r?: number; style?: CSSProperties; className?: string }) {
  return (
    <span
      className={cn("block shrink-0", className)}
      style={{ width: typeof w === "number" ? u(w) : w, height: u(h), background: c, borderRadius: r === undefined ? 999 : u(r), ...style }}
    />
  );
}

/** Racine : conteneur de requêtes (cqw), purement décoratif. */
function Root({ children, className, style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <div aria-hidden className={cn("absolute inset-0 overflow-hidden [container-type:inline-size]", className)} style={style}>
      {children}
    </div>
  );
}

/** Le motif de la charte : grille fine + orbite + point lumineux. Remplace toute « photo ». */
function OrbitPanel({ t, style, tilt = -14, dot = [72, 30] }: { t: Theme; style?: CSSProperties; tilt?: number; dot?: [number, number] }) {
  return (
    <div className="absolute overflow-hidden" style={{ background: t.surface, borderRadius: u(1), ...style }}>
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `linear-gradient(${t.line} 1px, transparent 1px), linear-gradient(90deg, ${t.line} 1px, transparent 1px)`,
          backgroundSize: `${u(3.2)} ${u(3.2)}`,
        }}
      />
      <div
        className="absolute inset-0"
        style={{ background: `radial-gradient(60% 55% at ${dot[0]}% ${dot[1]}%, ${t.accent}38, transparent 70%)` }}
      />
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        <ellipse
          cx="50"
          cy="54"
          rx="46"
          ry="22"
          transform={`rotate(${tilt} 50 54)`}
          fill="none"
          stroke={t.accent}
          strokeOpacity="0.85"
          strokeWidth="1.2"
          vectorEffect="non-scaling-stroke"
        />
        <ellipse
          cx="50"
          cy="54"
          rx="30"
          ry="13"
          transform={`rotate(${tilt} 50 54)`}
          fill="none"
          stroke={t.fg}
          strokeOpacity="0.18"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <span
        className="absolute rounded-full"
        style={{
          width: u(2.2),
          height: u(2.2),
          left: `${dot[0]}%`,
          top: `${dot[1]}%`,
          background: t.accent,
          boxShadow: `0 0 ${u(2.4)} ${t.accent}`,
        }}
      />
    </div>
  );
}

/* ───────────────────────── Site (ordinateur) ───────────────────────── */

/** Hauteur totale de la page longue, en cqw (sert au défilement au survol). */
const LONG = 173;

function SiteNav({ t }: { t: Theme }) {
  return (
    <div className="flex items-center justify-between" style={{ height: u(9), padding: `0 ${u(5)}`, borderBottom: `1px solid ${t.line}` }}>
      <span className="flex items-center" style={{ gap: u(1.2) }}>
        <B w={2.4} h={2.4} r={0.6} c={t.accent} />
        <B w={9} h={1.1} c={t.fg} />
      </span>
      <span className="flex items-center" style={{ gap: u(2.6) }}>
        <B w={5} c={t.muted} />
        <B w={6} c={t.muted} />
        <B w={4.5} c={t.muted} />
        <B w={10} h={2.8} r={0.5} c={t.accent} />
      </span>
    </div>
  );
}

function SiteHero({ t }: { t: Theme }) {
  return (
    <div className="relative" style={{ height: u(44) }}>
      <div className="absolute" style={{ left: u(5), top: u(6) }}>
        <span className="flex items-center" style={{ gap: u(1) }}>
          <B w={0.9} h={0.9} r={0} c={t.accent} />
          <B w={11} h={0.8} c={t.muted} />
        </span>
        <span className="flex flex-col" style={{ gap: u(1.5), marginTop: u(2.6) }}>
          <B w={40} h={3.4} r={0.6} c={t.fg} />
          <B w={33} h={3.4} r={0.6} c={t.fg} />
          <span className="flex" style={{ gap: u(1.2) }}>
            <B w={13} h={3.4} r={0.6} c={t.fg} />
            <B w={16} h={3.4} r={0.6} c={t.accent} />
          </span>
        </span>
        <span className="flex flex-col" style={{ gap: u(1.1), marginTop: u(3) }}>
          <B w={38} h={0.95} c={t.muted} />
          <B w={35} h={0.95} c={t.muted} />
          <B w={22} h={0.95} c={t.muted} />
        </span>
        <span className="flex" style={{ gap: u(1.4), marginTop: u(3.4) }}>
          <B w={13} h={3.6} r={0.5} c={t.accent} />
          <B w={11} h={3.6} r={0.5} c="transparent" style={{ boxShadow: `inset 0 0 0 1px ${t.muted}` }} />
        </span>
      </div>
      <OrbitPanel t={t} style={{ left: u(55), top: u(5), width: u(40), height: u(34) }} />
    </div>
  );
}

function SiteCards({ t }: { t: Theme }) {
  return (
    <div style={{ height: u(34), padding: `${u(4)} ${u(5)} 0` }}>
      <span className="flex items-center" style={{ gap: u(1) }}>
        <B w={0.9} h={0.9} r={0} c={t.accent} />
        <B w={8} h={0.8} c={t.muted} />
      </span>
      <B w={26} h={2.4} r={0.5} c={t.fg} style={{ marginTop: u(1.8) }} />
      <div className="grid grid-cols-3" style={{ gap: u(2.4), marginTop: u(3) }}>
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ background: t.surface, borderRadius: u(1), height: u(18), padding: u(2.4) }}>
            <B w={3.4} h={3.4} r={0.8} c={i === 0 ? t.accent : "transparent"} style={i ? { boxShadow: `inset 0 0 0 1px ${t.muted}` } : undefined} />
            <B w={14} h={1.2} c={t.fg} style={{ marginTop: u(2.6) }} />
            <B w={22} h={0.8} c={t.muted} style={{ marginTop: u(1.6) }} />
            <B w={17} h={0.8} c={t.muted} style={{ marginTop: u(1) }} />
          </div>
        ))}
      </div>
    </div>
  );
}

function SiteSplit({ t }: { t: Theme }) {
  return (
    <div className="relative" style={{ height: u(36) }}>
      <OrbitPanel t={t} tilt={10} dot={[28, 62]} style={{ left: u(5), top: u(4), width: u(42), height: u(28) }} />
      <div className="absolute flex flex-col" style={{ left: u(53), top: u(8), gap: u(1.4) }}>
        <B w={30} h={2.4} r={0.5} c={t.fg} />
        <B w={22} h={2.4} r={0.5} c={t.fg} />
        <span className="flex flex-col" style={{ gap: u(1.1), marginTop: u(2) }}>
          <B w={36} h={0.9} c={t.muted} />
          <B w={33} h={0.9} c={t.muted} />
          <B w={26} h={0.9} c={t.muted} />
        </span>
        <B w={12} h={1} c={t.accent} style={{ marginTop: u(2) }} />
      </div>
    </div>
  );
}

function SiteContact({ t }: { t: Theme }) {
  return (
    <div style={{ height: u(34), padding: `${u(3)} ${u(5)}` }}>
      <div className="grid grid-cols-2" style={{ background: t.surface, borderRadius: u(1.2), padding: u(3.6), gap: u(4), height: "100%" }}>
        <div className="flex flex-col" style={{ gap: u(1.4) }}>
          <B w={24} h={2.4} r={0.5} c={t.fg} />
          <B w={16} h={2.4} r={0.5} c={t.fg} />
          <B w={30} h={0.9} c={t.muted} style={{ marginTop: u(1.6) }} />
          <B w={26} h={0.9} c={t.muted} />
        </div>
        <div className="flex flex-col" style={{ gap: u(1.6) }}>
          {[0, 1].map((i) => (
            <B key={i} w="100%" h={3.4} r={0.5} c="transparent" style={{ boxShadow: `inset 0 0 0 1px ${t.muted}` }} />
          ))}
          <B w="100%" h={7} r={0.5} c="transparent" style={{ boxShadow: `inset 0 0 0 1px ${t.muted}` }} />
          <B w={12} h={3.4} r={0.5} c={t.accent} className="self-end" />
        </div>
      </div>
    </div>
  );
}

function SiteFooter({ t }: { t: Theme }) {
  return (
    <div className="flex justify-between" style={{ height: u(16), padding: `${u(4)} ${u(5)}`, borderTop: `1px solid ${t.line}` }}>
      <span className="flex items-start" style={{ gap: u(1.2) }}>
        <B w={2.4} h={2.4} r={0.6} c={t.accent} />
        <B w={9} h={1.1} c={t.fg} style={{ marginTop: u(0.6) }} />
      </span>
      <span className="flex" style={{ gap: u(6) }}>
        {[0, 1, 2].map((i) => (
          <span key={i} className="flex flex-col" style={{ gap: u(1.1) }}>
            <B w={7} h={0.8} c={t.fg} />
            <B w={9} h={0.7} c={t.muted} />
            <B w={6} h={0.7} c={t.muted} />
          </span>
        ))}
      </span>
    </div>
  );
}

/**
 * Site vitrine schématique. `long` : page complète (accueil, services, présentation, contact, pied de page)
 * qui défile au survol dans un `BrowserFrame` avec `scroll`.
 */
export function WireSite({ theme = "night", long = false }: { theme?: WireThemeName; long?: boolean }) {
  const t = wireThemes[theme];
  return (
    <Root
      style={
        {
          background: t.bg,
          // Décalage final du défilement : hauteur de la page moins la partie visible (16:10), en % de la page.
          "--shift": `${(-(1 - 62.5 / LONG) * 100).toFixed(2)}%`,
        } as CSSProperties
      }
    >
      <div data-scroll style={{ height: long ? u(LONG) : "100%" }}>
        <SiteNav t={t} />
        <SiteHero t={t} />
        <SiteCards t={t} />
        {long && (
          <>
            <SiteSplit t={t} />
            <SiteContact t={t} />
            <SiteFooter t={t} />
          </>
        )}
      </div>
    </Root>
  );
}

/** Étape « structure » : la même page en zones pointillées, comme un plan. */
export function WireStructure({ theme = "paper" }: { theme?: WireThemeName }) {
  const t = wireThemes[theme];
  const zone = (style: CSSProperties, cross = false) => (
    <div className="absolute" style={{ border: `1px dashed ${t.muted}`, borderRadius: u(0.8), ...style }}>
      {cross && (
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          <path d="M0 0L100 100M100 0L0 100" stroke={t.muted} strokeWidth="1" vectorEffect="non-scaling-stroke" />
        </svg>
      )}
    </div>
  );
  return (
    <Root style={{ background: t.bg }}>
      {zone({ left: u(5), top: u(3), width: u(14), height: u(3.4) })}
      {zone({ left: u(58), top: u(3), width: u(37), height: u(3.4) })}
      {zone({ left: u(5), top: u(13), width: u(42), height: u(14) })}
      {zone({ left: u(5), top: u(30), width: u(38), height: u(6) })}
      {zone({ left: u(5), top: u(39), width: u(13), height: u(4) })}
      {zone({ left: u(20), top: u(39), width: u(11), height: u(4) })}
      {zone({ left: u(54), top: u(12), width: u(41), height: u(32) }, true)}
      {[0, 1, 2].map((i) => (
        <span key={i}>{zone({ left: u(5 + i * 31), top: u(50), width: u(28), height: u(16) })}</span>
      ))}
    </Root>
  );
}

/** Étape « direction visuelle » : typographie, palette, boutons. */
export function WireDirection({ theme = "paper", palette }: { theme?: WireThemeName; palette?: string[] }) {
  const t = wireThemes[theme];
  const colors = palette ?? ["#050608", "#141923", "#064FCB", "#087BFF", "#E8EDF4"];
  return (
    <Root style={{ background: t.bg }}>
      <span
        className="absolute leading-none font-bold"
        style={{ left: u(5), top: u(5), fontSize: u(15), letterSpacing: "-0.05em", color: t.fg }}
      >
        Aa
      </span>
      <span className="absolute flex flex-col" style={{ left: u(5), top: u(25), gap: u(1.3) }}>
        <B w={30} h={2.6} r={0.5} c={t.fg} />
        <B w={22} h={1.6} r={0.4} c={t.fg} style={{ opacity: 0.7 }} />
        <B w={34} h={0.9} c={t.muted} style={{ marginTop: u(1) }} />
        <B w={30} h={0.9} c={t.muted} />
      </span>
      <span className="absolute flex" style={{ left: u(5), top: u(44), gap: u(1.4) }}>
        <B w={13} h={3.6} r={0.5} c={t.accent} />
        <B w={11} h={3.6} r={0.5} c="transparent" style={{ boxShadow: `inset 0 0 0 1px ${t.muted}` }} />
      </span>
      <span className="absolute grid grid-cols-5" style={{ left: u(50), top: u(5), width: u(45), height: u(32), gap: u(1.2) }}>
        {colors.map((c, i) => (
          <span key={c + i} style={{ background: c, borderRadius: u(0.8), boxShadow: `inset 0 0 0 1px ${t.line}` }} />
        ))}
      </span>
      <span className="absolute flex items-center" style={{ left: u(50), top: u(42), gap: u(1.6) }}>
        {[5.4, 3.6, 2.4].map((s) => (
          <span key={s} className="rounded-full" style={{ width: u(s), height: u(s), background: t.accent, opacity: s / 5.4 }} />
        ))}
        <B w={16} h={0.9} c={t.muted} />
      </span>
      <span className="absolute" style={{ left: u(50), top: u(50), width: u(45), height: 1, background: t.muted }} />
    </Root>
  );
}

/* ───────────────────────── Téléphone ───────────────────────── */

/** Version mobile schématique (dans un `PhoneFrame`). */
export function WirePhone({ theme = "night" }: { theme?: WireThemeName }) {
  const t = wireThemes[theme];
  return (
    <Root style={{ background: t.bg }}>
      <div className="flex items-center justify-between" style={{ padding: `${u(16)} ${u(8)} 0` }}>
        <span className="flex items-center" style={{ gap: u(2.4) }}>
          <B w={5.5} h={5.5} r={1.4} c={t.accent} />
          <B w={20} h={2.4} c={t.fg} />
        </span>
        <span className="flex flex-col items-end" style={{ gap: u(1.6) }}>
          <B w={8} h={0.9} c={t.fg} />
          <B w={5.5} h={0.9} c={t.fg} />
        </span>
      </div>
      <div style={{ padding: `${u(12)} ${u(8)} 0` }}>
        <span className="flex items-center" style={{ gap: u(2) }}>
          <B w={2} h={2} r={0} c={t.accent} />
          <B w={24} h={1.8} c={t.muted} />
        </span>
        <span className="flex flex-col" style={{ gap: u(2.6), marginTop: u(5) }}>
          <B w={80} h={6.6} r={1.2} c={t.fg} />
          <B w={66} h={6.6} r={1.2} c={t.fg} />
          <B w={46} h={6.6} r={1.2} c={t.accent} />
        </span>
        <span className="flex flex-col" style={{ gap: u(2.2), marginTop: u(6) }}>
          <B w={84} h={2} c={t.muted} />
          <B w={76} h={2} c={t.muted} />
          <B w={50} h={2} c={t.muted} />
        </span>
        <B w={84} h={10} r={1.2} c={t.accent} style={{ marginTop: u(7) }} />
        <B w={84} h={10} r={1.2} c="transparent" style={{ marginTop: u(2.6), boxShadow: `inset 0 0 0 1px ${t.muted}` }} />
      </div>
      <OrbitPanel t={t} dot={[66, 34]} style={{ left: u(8), top: u(150), width: u(84), height: u(58), borderRadius: u(3) }} />
    </Root>
  );
}

/* ───────────────────────── Réseaux sociaux ───────────────────────── */

export type PostKind = "orbit" | "quote" | "reel" | "stat" | "glow" | "carousel";

/** Publication carrée schématique. */
export function WirePost({ kind, theme = "night" }: { kind: PostKind; theme?: WireThemeName }) {
  const t = wireThemes[theme];
  if (kind === "orbit")
    return (
      <Root style={{ background: t.bg }}>
        <OrbitPanel t={t} style={{ inset: 0, borderRadius: 0 }} dot={[70, 26]} />
        <span className="absolute flex flex-col" style={{ left: u(9), bottom: u(10), gap: u(3) }}>
          <B w={50} h={6} r={1} c={t.fg} />
          <B w={34} h={6} r={1} c={t.fg} />
        </span>
      </Root>
    );
  if (kind === "quote")
    return (
      <Root style={{ background: t.accent }}>
        <span className="absolute leading-none font-bold" style={{ left: u(8), top: u(4), fontSize: u(34), color: t.onAccent }}>
          “
        </span>
        <span className="absolute flex flex-col" style={{ left: u(9), top: u(42), gap: u(3.4) }}>
          <B w={72} h={5} r={1} c={t.onAccent} />
          <B w={60} h={5} r={1} c={t.onAccent} />
          <B w={38} h={5} r={1} c={t.onAccent} />
        </span>
      </Root>
    );
  if (kind === "reel")
    return (
      <Root style={{ background: `linear-gradient(160deg, ${t.surface}, ${t.bg})` }}>
        <span
          className="absolute rounded-full"
          style={{ left: "50%", top: "46%", width: u(26), height: u(26), translate: "-50% -50%", background: `${t.fg}1f`, boxShadow: `inset 0 0 0 1px ${t.muted}` }}
        />
        <svg viewBox="0 0 10 10" className="absolute" style={{ left: "50%", top: "46%", width: u(10), height: u(10), translate: "-40% -50%" }}>
          <path d="M1 0.5L9.5 5L1 9.5Z" fill={t.fg} />
        </svg>
        <span className="absolute" style={{ left: u(9), right: u(9), bottom: u(9), height: u(1.6), background: t.muted, borderRadius: 99 }}>
          <span className="block h-full rounded-full" style={{ width: "38%", background: t.accent }} />
        </span>
      </Root>
    );
  if (kind === "stat")
    return (
      <Root style={{ background: t.surface }}>
        <B w={26} h={2.4} c={t.accent} style={{ position: "absolute", left: u(9), top: u(10) }} />
        <span className="absolute leading-none font-bold" style={{ left: u(8), top: u(24), fontSize: u(38), letterSpacing: "-0.06em", color: t.fg }}>
          01
        </span>
        <span className="absolute flex flex-col" style={{ left: u(9), bottom: u(11), gap: u(3) }}>
          <B w={64} h={3} c={t.muted} />
          <B w={44} h={3} c={t.muted} />
        </span>
      </Root>
    );
  if (kind === "glow")
    return (
      <Root style={{ background: t.bg }}>
        <span
          className="absolute inset-0"
          style={{ background: `radial-gradient(55% 55% at 62% 40%, ${t.accent}, transparent 72%)`, opacity: 0.85 }}
        />
        <span
          className="absolute rounded-full"
          style={{ left: "62%", top: "40%", width: u(30), height: u(30), translate: "-50% -50%", border: `1px solid ${t.fg}`, opacity: 0.5 }}
        />
        <B w={44} h={5} r={1} c={t.fg} style={{ position: "absolute", left: u(9), bottom: u(12) }} />
      </Root>
    );
  // carousel
  return (
    <Root style={{ background: t.bg }}>
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="absolute"
          style={{
            left: u(16 + i * 6),
            top: u(14 + i * 6),
            width: u(52),
            height: u(52),
            borderRadius: u(3),
            background: i === 2 ? t.accent : t.surface,
            boxShadow: `0 ${u(2)} ${u(6)} rgba(0,0,0,0.25), inset 0 0 0 1px ${t.line}`,
          }}
        />
      ))}
      <span className="absolute flex" style={{ left: "50%", bottom: u(8), translate: "-50% 0", gap: u(2) }}>
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className="rounded-full" style={{ width: u(2.4), height: u(2.4), background: i === 0 ? t.fg : t.muted }} />
        ))}
      </span>
    </Root>
  );
}

/** Format vertical (Reel, Story) schématique : sujet, sous-titres, progression. */
export function WireReel({ theme = "night", progress = 0.4, shape = "circle" }: { theme?: WireThemeName; progress?: number; shape?: "circle" | "orbit" | "bars" }) {
  const t = wireThemes[theme];
  return (
    <Root style={{ background: `linear-gradient(180deg, ${t.surface}, ${t.bg})` }}>
      <span className="absolute flex" style={{ left: u(8), right: u(8), top: u(8), gap: u(2) }}>
        {[0, 1, 2].map((i) => (
          <span key={i} className="block flex-1 overflow-hidden rounded-full" style={{ height: u(1.4), background: t.muted }}>
            <span className="block h-full" style={{ width: i === 0 ? "100%" : i === 1 ? `${progress * 100}%` : 0, background: t.fg }} />
          </span>
        ))}
      </span>
      {shape === "circle" && (
        <span
          className="absolute rounded-full"
          style={{ left: "50%", top: "40%", width: u(64), height: u(64), translate: "-50% -50%", background: `radial-gradient(circle at 35% 30%, ${t.accent}, ${t.surface} 72%)` }}
        />
      )}
      {shape === "orbit" && <OrbitPanel t={t} dot={[64, 32]} style={{ left: 0, right: 0, top: u(20), height: u(90), borderRadius: 0 }} />}
      {shape === "bars" && (
        <span className="absolute flex items-end" style={{ left: u(14), right: u(14), top: u(34), height: u(60), gap: u(4) }}>
          {[38, 62, 48, 86, 70].map((h, i) => (
            <span key={i} className="block flex-1" style={{ height: `${h}%`, background: i === 3 ? t.accent : t.muted, borderRadius: u(1.6) }} />
          ))}
        </span>
      )}
      <span className="absolute flex flex-col items-center" style={{ left: 0, right: 0, bottom: u(26), gap: u(2.6) }}>
        <B w={66} h={5.4} r={1.2} c={t.fg} style={{ opacity: 0.8 }} />
        <B w={44} h={5.4} r={1.2} c={t.fg} style={{ opacity: 0.45 }} />
      </span>
      <span className="absolute flex items-center" style={{ left: u(8), bottom: u(9), gap: u(3) }}>
        <span className="rounded-full" style={{ width: u(9), height: u(9), background: t.accent }} />
        <B w={30} h={2.4} c={t.fg} />
      </span>
    </Root>
  );
}
