import React from 'react';
import { C, TEXT, TITLE } from '../theme';

// Contours SIMPLIFIÉS (schéma indicatif) en [lon, lat]
export const FRANCE: [number, number][] = [[2.37,51.05],[2.55,51.09],[3.15,50.78],[4.23,49.96],[4.86,50.15],[4.85,49.79],[5.47,49.5],[6.36,49.46],[7.05,49.13],[8.23,48.96],[7.8,48.59],[7.58,48.12],[7.59,47.58],[7.0,47.5],[6.95,47.33],[6.69,47.06],[6.45,46.93],[6.13,46.56],[6.07,46.41],[6.0,46.2],[6.3,46.28],[6.8,46.42],[6.8,46.0],[7.0,45.6],[6.63,45.1],[7.0,44.7],[6.9,44.36],[7.5,43.79],[7.27,43.7],[6.6,43.2],[5.9,43.1],[5.37,43.3],[4.8,43.4],[4.2,43.47],[3.5,43.27],[3.05,42.9],[3.17,42.44],[2.0,42.4],[1.4,42.6],[0.7,42.85],[-0.3,42.8],[-1.4,43.1],[-1.78,43.37],[-1.45,43.6],[-1.25,44.4],[-1.2,45.3],[-1.1,45.9],[-1.25,46.3],[-2.0,46.8],[-2.2,47.25],[-2.7,47.5],[-3.5,47.7],[-4.4,47.9],[-4.75,48.35],[-4.6,48.65],[-3.6,48.8],[-2.8,48.6],[-2.0,48.65],[-1.55,48.65],[-1.6,49.2],[-1.9,49.7],[-1.3,49.65],[-0.6,49.35],[0.1,49.45],[0.5,49.75],[1.4,50.1],[1.6,50.7],[1.85,50.95]];
export const CORSE: [number, number][] = [[9.4,42.95],[9.55,42.1],[9.25,41.37],[8.6,41.9],[8.7,42.55]];
export const DOUBS: [number, number][] = [[5.8,47.18],[5.85,47.32],[6.05,47.4],[6.25,47.42],[6.45,47.46],[6.62,47.5],[6.78,47.55],[6.92,47.58],[7.0,47.5],[6.98,47.42],[6.93,47.33],[6.84,47.24],[6.76,47.15],[6.69,47.06],[6.55,46.98],[6.45,46.93],[6.4,46.85],[6.3,46.73],[6.18,46.62],[6.11,46.57],[6.05,46.7],[5.98,46.82],[5.95,46.95],[5.88,47.05]];
export const TOWNS = {
  pierrefontaine: { name: 'Pierrefontaine-les-Varans', lon: 6.54, lat: 47.215 },
  besancon: { name: 'Besançon', lon: 6.024, lat: 47.238 },
  valdahon: { name: 'Valdahon', lon: 6.345, lat: 47.15 },
  maiche: { name: 'Maîche', lon: 6.803, lat: 47.252 },
  morteau: { name: 'Morteau', lon: 6.607, lat: 47.057 },
  pontarlier: { name: 'Pontarlier', lon: 6.354, lat: 46.904 },
};
const COS = Math.cos((47 * Math.PI) / 180);
/** projection équirectangulaire, échelle k (px par degré de latitude), centrée sur (lon0, lat0) à l'écran (cx, cy) */
export const proj = (lon: number, lat: number, v: View) => [v.cx + (lon - v.lon) * COS * v.k, v.cy - (lat - v.lat) * v.k] as [number, number];
export type View = { lon: number; lat: number; k: number; cx: number; cy: number };
export const pathOf = (pts: [number, number][], v: View, close = true) => pts.map((p, i) => { const [x, y] = proj(p[0], p[1], v); return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`; }).join(' ') + (close ? ' Z' : '');

/** Arc entre deux villes (courbe de Bézier quadratique) */
export const arcPath = (a: [number, number], b: [number, number], bend = 0.25) => {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1];
  return `M${a[0]} ${a[1]} Q${mx - dy * bend} ${my + dx * bend} ${b[0]} ${b[1]}`;
};

export const TownDot: React.FC<{ x: number; y: number; label: string; p: number; main?: boolean; side?: 'l' | 'r'; pulse?: number }> = ({ x, y, label, p, main, side = 'r', pulse = 0 }) => {
  if (p <= 0) return null;
  const r = main ? 13 : 9;
  return (
    <div style={{ position: 'absolute', left: x, top: y, opacity: Math.min(1, p * 1.5) }}>
      <div style={{ position: 'absolute', left: -r * 3, top: -r * 3, width: r * 6, height: r * 6, borderRadius: '50%', border: `2px solid ${C.light}`, transform: `scale(${0.4 + pulse * 1.2})`, opacity: (1 - pulse) * 0.8 }} />
      <div style={{ position: 'absolute', left: -r, top: -r, width: r * 2, height: r * 2, borderRadius: '50%', background: main ? C.blue : C.white, boxShadow: `0 0 ${main ? 30 : 16}px ${main ? C.blue : C.light}`, transform: `scale(${p})`, border: main ? '3px solid #fff' : undefined }} />
      <div style={{ position: 'absolute', top: main ? -24 : -17, [side === 'r' ? 'left' : 'right']: r + 14, whiteSpace: 'nowrap', fontFamily: main ? TITLE : TEXT, fontWeight: main ? 800 : 600, fontSize: main ? 36 : 30, color: main ? C.white : 'rgba(247,249,252,0.88)', textShadow: '0 2px 12px rgba(0,0,0,0.8)', transform: `translateX(${(1 - p) * (side === 'r' ? -14 : 14)}px)` } as React.CSSProperties}>{label}</div>
    </div>
  );
};
