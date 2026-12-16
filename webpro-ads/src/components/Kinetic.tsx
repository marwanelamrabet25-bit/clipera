import React from 'react';
import { useCurrentFrame } from 'remotion';
import { C, TITLE } from '../theme';
import { spr, sprVel, lerp, easeInOut, clamp } from '../lib/anim';
import { useOnScreen, CoverCtx } from '../lib/timeline';

export type KWord = { t: string; at: number; color?: string; br?: boolean };

/**
 * Typographie cinétique : chaque mot entre sur son propre repère (frame), à ressort, avec un léger flou
 * de mouvement proportionnel à la vitesse. Sortie commune à `out`.
 */
export const Kinetic: React.FC<{
  words: KWord[]; out?: number; size?: number; weight?: number; top: number; align?: 'center' | 'left';
  lineHeight?: number; from?: 'up' | 'down' | 'scale'; letter?: number; color?: string; width?: number; left?: number; glow?: boolean;
}> = ({ words, out = 1e9, size = 110, weight = 800, top, align = 'center', lineHeight = 1.02, from = 'up', letter = -2, color = C.white, width = 780, left = 150, glow }) => {
  const frame = useCurrentFrame();
  useOnScreen(words.map((w) => w.t).join(' '), Math.min(...words.map((w) => w.at)), out);
  const o = lerp(frame, out, out + 16, 0, 1, easeInOut);
  const inCover = React.useContext(CoverCtx);
  if (inCover && top < 700) return null;
  if (frame < Math.min(...words.map((w) => w.at)) - 2) return null;
  if (o >= 1) return null;
  const lines: KWord[][] = [[]];
  words.forEach((w) => { if (w.br && lines[lines.length - 1].length) lines.push([]); lines[lines.length - 1].push(w); });
  return (
    <div style={{ position: 'absolute', top, left, width, textAlign: align, fontFamily: TITLE, fontWeight: weight, fontSize: size, lineHeight, letterSpacing: letter, color }}>
      {lines.map((ln, li) => (
        <div key={li} style={{ whiteSpace: 'nowrap' }}>
          {ln.map((w, i) => {
            const cfg = { damping: 15, stiffness: 150, mass: 0.8 };
            const p = spr(frame, w.at, cfg);
            const v = Math.abs(sprVel(frame, w.at, cfg));
            const blurIn = clamp(v * 60, 0, 9) + (1 - clamp(p * 3)) * 6;
            const dy = from === 'up' ? (1 - p) * size * 0.75 : from === 'down' ? -(1 - p) * size * 0.75 : 0;
            const sc = from === 'scale' ? 0.75 + 0.25 * p : 1;
            const outDy = -o * size * 0.35;
            return (
              <span key={i} style={{
                display: 'inline-block', marginRight: i < ln.length - 1 ? '0.24em' : 0,
                transform: `translateY(${dy + outDy}px) scale(${sc})`, opacity: clamp(p * 1.6) * (1 - o),
                filter: `blur(${blurIn + o * 8}px)`, color: w.color ?? color,
                textShadow: glow && w.color ? `0 0 30px ${w.color}55` : undefined,
              }}>{w.t}</span>
            );
          })}
        </div>
      ))}
    </div>
  );
};

/** Petite étiquette (Inter) */
export const Label: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <div style={{ fontFamily: "'Inter', sans-serif", fontWeight: 600, fontSize: 30, letterSpacing: 4, textTransform: 'uppercase', color: C.light, ...style }}>{children}</div>
);
