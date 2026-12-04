import React from 'react';
import { Img, staticFile, useCurrentFrame } from 'remotion';
import arc from '../../data/logo_arc.json';
import { TraceLine } from './TraceLine';
import { lerp, spr, easeInOut } from '../lib/anim';

/**
 * Animation de logo : la ligne bleue retrace l'arc du W (chemin mesuré sur le logo), puis le logo se révèle
 * par un balayage qui suit l'arc, avec un éclat lumineux.
 */
export const LogoReveal: React.FC<{ at: number; cx?: number; cy: number; width?: number; out?: number }> = ({ at, cx = 540, cy, width = 760, out }) => {
  const frame = useCurrentFrame();
  if (frame < at) return null;
  const k = width / 2172;
  const h = 724 * k;
  const reveal = lerp(frame, at + 22, at + 58, 0, 1, easeInOut);
  const s = 0.94 + 0.06 * spr(frame, at + 18, { damping: 20, stiffness: 90 });
  const flash = Math.max(0, lerp(frame, at + 40, at + 52, 0, 1) - lerp(frame, at + 52, at + 90, 0, 1));
  const o = out !== undefined ? lerp(frame, out, out + 18, 1, 0) : 1;
  return (
    <div style={{ position: 'absolute', left: cx - width / 2, top: cy - h / 2, width, height: h, transform: `scale(${s})`, opacity: o }}>
      <div style={{ position: 'absolute', inset: 0, clipPath: `inset(-20% ${(1 - reveal) * 100}% -20% 0)`, filter: `blur(${(1 - reveal) * 6}px) brightness(${1 + flash * 0.35})` }}>
        <Img src={staticFile('logo.png')} style={{ width: '100%', height: '100%' }} />
      </div>
      <div style={{ position: 'absolute', left: '-10%', top: '-30%', width: '60%', height: '160%', borderRadius: '50%', background: 'radial-gradient(circle, rgba(0,168,255,0.35), rgba(0,168,255,0) 65%)', opacity: flash, mixBlendMode: 'screen' }} />
      <TraceLine d={(arc as any).d} viewBox="0 0 2172 724" start={at} dur={40} width={14} tail={1} fadeOut={at + 52} />
    </div>
  );
};
