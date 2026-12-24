import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { ReactNode } from "react";
import { SITE_URL, contact } from "@/config/site";
import { formatPrice, offerById } from "@/config/offers";
import { doubsMap } from "@/content/doubs-map";

export const ogSize = { width: 1200, height: 630 };
export const ogContentType = "image/png";

const INK = "#050608";
const INK_2 = "#0B0E14";
const NIGHT = "#141923";
const PAPER = "#F7F9FC";
const MIST = "#B7C0CE";
const ELECTRIC = "#087BFF";
const GLOW = "#00A8FF";

type Assets = { logo: string; map: string; fonts: { name: string; data: Buffer; weight: 500 | 700 | 800; style: "normal" }[] };
let assets: Promise<Assets> | null = null;

function loadAssets() {
  assets ??= (async () => {
    const root = process.cwd();
    const [logo, map, w500, w700, w800] = await Promise.all([
      readFile(join(root, "public/brand/logo-horizontal.png")),
      readFile(join(root, "public/doubs-map.svg")),
      readFile(join(root, "src/fonts/og/manrope-latin-500-normal.woff")),
      readFile(join(root, "src/fonts/og/manrope-latin-700-normal.woff")),
      readFile(join(root, "src/fonts/og/manrope-latin-800-normal.woff")),
    ]);
    return {
      logo: `data:image/png;base64,${logo.toString("base64")}`,
      map: `data:image/svg+xml;base64,${map.toString("base64")}`,
      fonts: [
        { name: "Manrope", data: w500, weight: 500 as const, style: "normal" as const },
        { name: "Manrope", data: w700, weight: 700 as const, style: "normal" as const },
        { name: "Manrope", data: w800, weight: 800 as const, style: "normal" as const },
      ],
    };
  })();
  return assets;
}

const host = new URL(SITE_URL).hostname.replace(/^www\./, "");

/** Emplacement photo : règle des tiers et point d'accroche, comme sur le site. */
function Photo({ w, h, dark = true }: { w: number; h: number; dark?: boolean }) {
  const f = Math.round(Math.min(w, h) * 0.17);
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <rect width={w} height={h} fill={dark ? NIGHT : "#DCE2EB"} />
      <path
        d={`M${w / 3} 0V${h}M${(w * 2) / 3} 0V${h}M0 ${h / 3}H${w}M0 ${(h * 2) / 3}H${w}`}
        stroke={dark ? PAPER : INK}
        strokeOpacity={dark ? 0.2 : 0.16}
        fill="none"
      />
      {dark && <rect x={(w * 2) / 3 - f / 2} y={h / 3 - f / 2} width={f} height={f} fill="none" stroke={GLOW} strokeWidth="2" />}
    </svg>
  );
}

/** Le plan d'une page d'accueil, sur feuille blanche : la même image que dans le premier écran du site. */
function Plan() {
  return (
    <div style={{ position: "absolute", left: 706, top: 84, width: 566, height: 620, display: "flex", flexDirection: "column", background: PAPER, color: INK, padding: "36px 40px" }}>
      <div style={{ flexShrink: 0, fontSize: 22, fontWeight: 800, letterSpacing: -0.6 }}>Votre entreprise</div>
      <div style={{ flexShrink: 0, marginTop: 30, fontSize: 59, lineHeight: 1.04, fontWeight: 800, letterSpacing: -3.4, display: "flex", flexDirection: "column" }}>
        <span>Électricien</span>
        <span>à Pierrefontaine</span>
      </div>
      <div style={{ flexShrink: 0, marginTop: 28, width: 132, height: 52, display: "flex", alignItems: "center", justifyContent: "center", background: ELECTRIC, fontSize: 21, fontWeight: 700, letterSpacing: -0.4 }}>
        Appeler
      </div>
      <div style={{ flexShrink: 0, marginTop: 32, display: "flex" }}>
        <Photo w={486} h={300} />
      </div>
    </div>
  );
}

/** Les trois formats d'une publication : vidéo verticale, portrait, carré. */
function Formats() {
  const card = { position: "absolute" as const, display: "flex", overflow: "hidden", borderRadius: 8 };
  return (
    <div style={{ position: "absolute", left: 640, top: 0, width: 560, height: 630, display: "flex" }}>
      <div style={{ ...card, left: 0, bottom: 84, width: 214, height: 380, border: "1px solid rgba(183,192,206,0.24)" }}>
        <Photo w={214} h={380} />
      </div>
      <div style={{ ...card, left: 230, bottom: 84, width: 178, height: 222, flexDirection: "column", background: PAPER }}>
        <Photo w={178} h={150} dark={false} />
        <div style={{ marginTop: 18, marginLeft: 16, width: 120, height: 10, background: INK }} />
        <div style={{ marginTop: 10, marginLeft: 16, width: 78, height: 10, background: INK }} />
      </div>
      <div style={{ ...card, left: 424, bottom: 84, width: 178, height: 178, background: ELECTRIC }}>
        <div style={{ position: "absolute", left: 16, bottom: 38, width: 104, height: 10, background: INK }} />
        <div style={{ position: "absolute", left: 16, bottom: 18, width: 66, height: 10, background: INK }} />
      </div>
    </div>
  );
}

/** Le tableau des tarifs : montants lus dans src/config/offers.ts. */
function Prices() {
  const pack = offerById("pack").billing;
  const rows = [
    { label: "Site internet", price: formatPrice(offerById("site").billing[0].amount), note: "paiement unique" },
    { label: "Réseaux sociaux", price: formatPrice(offerById("social").billing[0].amount), note: "par mois" },
    { label: "WEBPRO PACK", price: formatPrice(pack[0].amount), note: `puis ${formatPrice(pack[1].amount)} par mois` },
  ];
  return (
    <div style={{ position: "absolute", left: 690, top: 44, width: 446, display: "flex", flexDirection: "column" }}>
      {rows.map((r, i) => {
        const last = i === rows.length - 1;
        return (
          <div
            key={r.label}
            style={{
              display: "flex",
              flexDirection: "column",
              padding: last ? "24px 28px 28px" : "0 28px 24px",
              marginBottom: last ? 0 : 24,
              background: last ? NIGHT : INK,
              borderTop: last ? `3px solid ${ELECTRIC}` : "none",
              borderBottom: last ? "none" : "1px solid rgba(183,192,206,0.24)",
            }}
          >
            <div style={{ fontSize: 24, fontWeight: 700, color: PAPER, letterSpacing: -0.4 }}>{r.label}</div>
            <div style={{ marginTop: 4, fontSize: 58, lineHeight: 1.1, fontWeight: 800, color: PAPER, letterSpacing: -3 }}>{r.price}</div>
            <div style={{ fontSize: 22, fontWeight: 500, color: MIST }}>{r.note}</div>
          </div>
        );
      })}
    </div>
  );
}

/** Le Doubs, commune par commune, et la base de l'agence. */
function DoubsMap({ map }: { map: string }) {
  const s = 0.84;
  const [x, y] = doubsMap.places["Pierrefontaine-les-Varans"];
  return (
    <div style={{ position: "absolute", left: 672, top: 46, width: 584 * s, height: 643 * s, display: "flex" }}>
      <img src={map} width={584 * s} height={643 * s} alt="" />
      <div style={{ position: "absolute", left: x * s - 9, top: y * s - 9, width: 18, height: 18, background: ELECTRIC }} />
      <div style={{ position: "absolute", left: x * s - 1, top: y * s - 34, width: 2, height: 26, background: ELECTRIC }} />
      <div style={{ position: "absolute", left: x * s - 170, top: y * s - 74, width: 340, display: "flex", justifyContent: "center", color: PAPER, fontSize: 25, fontWeight: 700, letterSpacing: -0.6 }}>
        Pierrefontaine-les-Varans
      </div>
    </div>
  );
}

export type OgVisual = "plan" | "formats" | "prices" | "map";

/** Image de partage avec visuel : le titre à gauche sur fond noir, un élément du site à droite. */
export async function ogImage({ title, subtitle, visual }: { title: string; subtitle?: string; visual: OgVisual }) {
  const { logo, map, fonts } = await loadAssets();
  const visuals: Record<OgVisual, ReactNode> = { plan: <Plan />, formats: <Formats />, prices: <Prices />, map: <DoubsMap map={map} /> };
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", overflow: "hidden", background: INK, fontFamily: "Manrope" }}>
        {visuals[visual]}
        <div style={{ position: "absolute", left: 64, top: 64, width: 580, height: 502, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <img src={logo} width={326} height={48} alt="" />
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ color: PAPER, fontSize: title.length > 40 ? 62 : 72, fontWeight: 800, lineHeight: 1.02, letterSpacing: -3.4 }}>{title}</div>
            {subtitle && <div style={{ marginTop: 26, width: 520, color: MIST, fontSize: 27, lineHeight: 1.35, fontWeight: 500, letterSpacing: -0.3 }}>{subtitle}</div>}
          </div>
          <div style={{ display: "flex", color: PAPER, fontSize: 25, fontWeight: 700, letterSpacing: -0.3 }}>{host}</div>
        </div>
      </div>
    ),
    { ...ogSize, fonts },
  );
}

/** Image de partage pleine surface : blanche pour un article, bleue avec le numéro pour la page Contact. */
export async function ogSheet({ title, note, tone }: { title: string; note?: string; tone: "paper" | "electric" }) {
  const { logo, fonts } = await loadAssets();
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: INK, fontFamily: "Manrope" }}>
        <div style={{ height: 142, padding: "0 64px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <img src={logo} width={326} height={48} alt="" />
          <div style={{ color: PAPER, fontSize: 25, fontWeight: 700, letterSpacing: -0.3 }}>{host}</div>
        </div>
        <div
          style={{
            height: 488,
            padding: "56px 64px 52px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            background: tone === "paper" ? PAPER : ELECTRIC,
            color: INK_2,
          }}
        >
          <div style={{ maxWidth: 1020, fontSize: tone === "paper" ? 74 : 62, lineHeight: 1.03, fontWeight: 800, letterSpacing: -3.6 }}>{title}</div>
          {tone === "electric" ? (
            <div style={{ display: "flex", borderTop: `3px solid ${INK}`, paddingTop: 6, fontSize: 174, lineHeight: 1.1, fontWeight: 800, letterSpacing: -10, whiteSpace: "nowrap" }}>
              {contact.phoneDisplay}
            </div>
          ) : (
            note && (
              <div style={{ display: "flex", alignItems: "center", fontSize: 27, fontWeight: 500 }}>
                <div style={{ width: 16, height: 16, marginRight: 16, background: ELECTRIC }} />
                {note}
              </div>
            )
          )}
        </div>
      </div>
    ),
    { ...ogSize, fonts },
  );
}
