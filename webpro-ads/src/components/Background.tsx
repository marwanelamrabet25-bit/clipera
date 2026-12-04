import React, { useMemo } from 'react';
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from 'remotion';
import topo from '../../data/topo.json';
import { C } from '../theme';
import { rnd } from '../lib/anim';

export type Cam = { x?: number; y?: number; s?: number };

/** Lignes de niveau (relief du Haut-Doubs) : 2 plans en parallaxe + lumière qui court le long des courbes. */
const TopoLayer: React.FC<{ layer: 'far' | 'near'; frame: number; cam: Cam; opacity: number; glow: number; hue?: string }> = ({ layer, frame, cam, opacity, glow, hue = C.blue }) => {
  const L = (topo as any)[layer] as { W: number; H: number; paths: { d: string; l: number; len: number }[] };
  const par = layer === 'far' ? 0.25 : 0.55;
  const drift = layer === 'far' ? 0.12 : 0.22; // px / frame
  const x = -(L.W - 1080) / 2 + (cam.x ?? 0) * par + Math.sin(frame / 900) * 18;
  const y = -(L.H - 1920) / 2 - frame * drift * 0.35 + (cam.y ?? 0) * par;
  const s = 1 + ((cam.s ?? 1) - 1) * par;
  const pulses = useMemo(() => L.paths.map((p, i) => ({ i, sp: 0.6 + rnd(i + (layer === 'far' ? 0 : 999)) * 1.4, off: rnd(i * 7.1) * 1000, on: rnd(i * 3.3) > (layer === 'far' ? 0.82 : 0.6) && p.len > 500 })), [layer]);
  return (
    <svg width={L.W} height={L.H} style={{ position: 'absolute', left: 0, top: 0, transform: `translate(${x}px, ${y}px) scale(${s})`, transformOrigin: '540px 960px', overflow: 'visible' }}>
      <g fill="none" stroke={hue} strokeLinecap="round">
        {L.paths.map((p, i) => (
          <path key={i} d={p.d} strokeWidth={layer === 'far' ? 1.1 : 1.6} strokeOpacity={opacity * (0.55 + p.l * 0.6) * (1 + glow * 1.2)} />
        ))}
      </g>
      <g fill="none" stroke={C.light} strokeLinecap="round" style={{ filter: 'drop-shadow(0 0 6px rgba(0,168,255,0.9))' }}>
        {pulses.filter((p) => p.on).map(({ i, sp, off }) => (
          <path key={i} d={L.paths[i].d} pathLength={1000} strokeWidth={layer === 'far' ? 1.4 : 2.2}
            strokeDasharray={`${70 + glow * 120} 1000`} strokeDashoffset={-((frame * sp + off) % 1070) + 70}
            strokeOpacity={(0.35 + glow * 0.5) * (layer === 'far' ? 0.6 : 1)} />
        ))}
      </g>
    </svg>
  );
};

export const Background: React.FC<{ cam?: Cam; glow?: number; dim?: number; tint?: number }> = ({ cam = {}, glow = 0, dim = 0, tint = 0 }) => {
  const frame = useCurrentFrame();
  const breathe = 0.5 + 0.5 * Math.sin(frame / 140);
  const gx = Math.floor(rnd(frame) * 512), gy = Math.floor(rnd(frame + 0.5) * 512);
  return (
    <AbsoluteFill style={{ background: C.black, overflow: 'hidden' }}>
      <AbsoluteFill style={{ opacity: 1 - dim * 0.7, filter: tint ? `saturate(${1 - tint * 0.8}) brightness(${1 - tint * 0.3})` : undefined }}>
        <TopoLayer layer="far" frame={frame} cam={cam} opacity={0.11} glow={glow} />
        <TopoLayer layer="near" frame={frame} cam={cam} opacity={0.15} glow={glow} />
        {/* halos */}
        <div style={{ position: 'absolute', left: -380, top: -300, width: 1100, height: 1100, borderRadius: '50%', background: `radial-gradient(circle, rgba(8,123,255,${0.22 + breathe * 0.06 + glow * 0.1}) 0%, rgba(8,123,255,0) 62%)` }} />
        <div style={{ position: 'absolute', right: -420, bottom: -280, width: 1200, height: 1200, borderRadius: '50%', background: `radial-gradient(circle, rgba(0,168,255,${0.16 + (1 - breathe) * 0.06 + glow * 0.08}) 0%, rgba(0,168,255,0) 60%)` }} />
      </AbsoluteFill>
      {/* vignette */}
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 45%, rgba(5,6,8,0) 45%, rgba(5,6,8,0.75) 100%)' }} />
      {/* grain très léger */}
      <AbsoluteFill style={{ backgroundImage: `url(${staticFile('grain.png')})`, backgroundPosition: `${gx}px ${gy}px`, opacity: 0.045, mixBlendMode: 'overlay' }} />
    </AbsoluteFill>
  );
};

/** grain par-dessus tout (appliqué en dernier calque) */
export const Grain: React.FC = () => {
  const frame = useCurrentFrame();
  const gx = Math.floor(rnd(frame * 1.7) * 512), gy = Math.floor(rnd(frame * 2.3) * 512);
  return <AbsoluteFill style={{ backgroundImage: `url(${staticFile('grain.png')})`, backgroundPosition: `${gx}px ${gy}px`, opacity: 0.035, mixBlendMode: 'overlay', pointerEvents: 'none' }} />;
};
