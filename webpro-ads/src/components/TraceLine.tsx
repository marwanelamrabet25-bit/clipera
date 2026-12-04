import React from 'react';
import { useCurrentFrame } from 'remotion';
import { getLength, getPointAtLength } from '@remotion/paths';
import { C } from '../theme';
import { lerp, easeInOut } from '../lib/anim';

/**
 * Fil rouge : ligne bleu électrique qui « trace » un chemin, avec tête lumineuse et traîne qui s'efface.
 * start/end en frames. tail : longueur de traîne visible (0..1) — 1 = la ligne reste entière.
 */
export const TraceLine: React.FC<{ d: string; start: number; dur: number; tail?: number; width?: number; fadeOut?: number; viewBox?: string; style?: React.CSSProperties; head?: boolean }> = ({ d, start, dur, tail = 1, width = 6, fadeOut, viewBox = '0 0 1080 1920', style, head = true }) => {
  const frame = useCurrentFrame();
  if (frame < start) return null;
  const p = lerp(frame, start, start + dur, 0, 1, easeInOut);
  const len = getLength(d);
  const headL = p * len;
  const tailL = Math.max(0, headL - tail * len);
  const fo = fadeOut !== undefined ? lerp(frame, fadeOut, fadeOut + 20, 1, 0) : 1;
  if (fo <= 0) return null;
  const pt = getPointAtLength(d, Math.min(headL, len - 0.01));
  const visible = headL - tailL;
  return (
    <svg viewBox={viewBox} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible', opacity: fo, ...style }}>
      <defs>
        <linearGradient id="tl-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={C.blue} /><stop offset="1" stopColor={C.light} /></linearGradient>
      </defs>
      <path d={d} fill="none" stroke={C.blue} strokeWidth={width * 3.2} strokeLinecap="round" strokeOpacity={0.22}
        strokeDasharray={`${visible} ${len * 2}`} strokeDashoffset={-tailL} style={{ filter: 'blur(10px)' }} />
      <path d={d} fill="none" stroke="url(#tl-g)" strokeWidth={width} strokeLinecap="round"
        strokeDasharray={`${visible} ${len * 2}`} strokeDashoffset={-tailL} style={{ filter: 'drop-shadow(0 0 8px rgba(8,123,255,0.9))' }} />
      {head && p < 1 && (
        <g>
          <circle cx={pt.x} cy={pt.y} r={width * 3.2} fill={C.light} opacity={0.25} style={{ filter: 'blur(8px)' }} />
          <circle cx={pt.x} cy={pt.y} r={width * 0.95} fill="#FFFFFF" style={{ filter: 'drop-shadow(0 0 10px #00A8FF)' }} />
        </g>
      )}
    </svg>
  );
};
