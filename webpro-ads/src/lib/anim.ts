import { interpolate, spring, Easing } from 'remotion';
export const FPS = 60;
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** ressort à partir de la frame `start` */
export const spr = (frame: number, start: number, cfg: { damping?: number; stiffness?: number; mass?: number } = {}, durationInFrames?: number) =>
  spring({ frame: frame - start, fps: FPS, config: { damping: cfg.damping ?? 16, stiffness: cfg.stiffness ?? 120, mass: cfg.mass ?? 0.9 }, durationInFrames });
/** vitesse du ressort (pour le flou de mouvement) */
export const sprVel = (frame: number, start: number, cfg?: any) => spr(frame, start, cfg) - spr(frame - 1, start, cfg);
export const ease = Easing.bezier(0.22, 1, 0.36, 1); // easeOutQuint-like
export const easeInOut = Easing.bezier(0.65, 0, 0.35, 1);
export const lerp = (frame: number, a: number, b: number, from: number, to: number, e = ease) =>
  interpolate(frame, [a, b], [from, to], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: e });
/** apparition puis disparition : 0→1 sur [in, in+dIn], 1→0 sur [out, out+dOut] */
export const inOut = (frame: number, inF: number, outF: number, dIn = 18, dOut = 18) =>
  Math.min(lerp(frame, inF, inF + dIn, 0, 1), lerp(frame, outF, outF + dOut, 1, 0, easeInOut));
/** pseudo-aléatoire déterministe */
export const rnd = (seed: number) => { const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
