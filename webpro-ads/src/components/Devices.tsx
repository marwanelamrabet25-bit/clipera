import React from 'react';
import { useCurrentFrame } from 'remotion';
import { lerp, easeInOut } from '../lib/anim';
import { TEXT } from '../theme';
import { CoverCtx } from '../lib/timeline';

/** Balayage lumineux diagonal sur un écran, déclenché à `at` (frame). */
export const LightSweep: React.FC<{ at: number; dur?: number; strength?: number }> = ({ at, dur = 50, strength = 0.22 }) => {
  const frame = useCurrentFrame();
  if (frame < at || frame > at + dur) return null;
  const p = lerp(frame, at, at + dur, -0.6, 1.6, easeInOut);
  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden', borderRadius: 'inherit' }}>
      <div style={{ position: 'absolute', top: '-50%', left: `${p * 100 - 30}%`, width: '45%', height: '200%', transform: 'rotate(18deg)',
        background: `linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,${strength}) 50%, rgba(255,255,255,0) 100%)` }} />
    </div>
  );
};

type DevProps = {
  x: number; y: number; scale?: number; rx?: number; ry?: number; rz?: number; opacity?: number;
  sweepAt?: number; children?: React.ReactNode; shadow?: number; style?: React.CSSProperties; blur?: number;
};

/** Téléphone 3D légère : châssis graphite, reflet de vitre, ombre portée réaliste. Écran 390×844 (CSS px). */
export const Phone: React.FC<DevProps & { screenBg?: string }> = ({ x, y, scale = 1, rx = 0, ry = 0, rz = 0, opacity = 1, sweepAt, children, shadow = 1, screenBg = '#0B0D11', style, blur = 0 }) => {
  const Wd = 430, Hd = 884; // châssis
  return (
    <div style={{ position: 'absolute', left: x - Wd / 2, top: y - Hd / 2, width: Wd, height: Hd, perspective: 2200, opacity, filter: blur ? `blur(${blur}px)` : undefined, ...style }}>
      {/* ombre au sol */}
      <div style={{ position: 'absolute', left: 30, right: 30, bottom: -60, height: 90, borderRadius: '50%', background: 'rgba(0,0,0,0.75)', filter: 'blur(36px)', opacity: shadow, transform: `scale(${scale}) translateY(${(scale - 1) * 300}px)` }} />
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${scale}) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg)`, transformStyle: 'preserve-3d' }}>
        {/* tranche */}
        <div style={{ position: 'absolute', inset: 0, borderRadius: 72, background: 'linear-gradient(145deg,#3a3f48 0%,#15181d 35%,#0b0d10 60%,#2c3038 100%)', boxShadow: `0 60px 120px rgba(0,0,0,${0.55 * shadow}), 0 20px 40px rgba(0,0,0,${0.4 * shadow}), inset 0 0 0 2px rgba(255,255,255,0.07)` }} />
        <div style={{ position: 'absolute', inset: 6, borderRadius: 66, background: '#050608', boxShadow: 'inset 0 0 0 1.5px rgba(255,255,255,0.05)' }} />
        {/* écran */}
        <div style={{ position: 'absolute', left: 20, top: 20, width: 390, height: 844, borderRadius: 54, overflow: 'hidden', background: screenBg, fontFamily: TEXT }}>
          {children}
          {/* île */}
          <div style={{ position: 'absolute', left: 140, top: 14, width: 110, height: 32, borderRadius: 20, background: '#000' }} />
          {sweepAt !== undefined && <LightSweep at={sweepAt} />}
          {/* reflet de vitre */}
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(118deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.02) 28%, rgba(255,255,255,0) 45%)', pointerEvents: 'none' }} />
        </div>
      </div>
    </div>
  );
};

/** Ordinateur portable : écran 1280×800 (CSS px) réduit, base en perspective. */
export const Laptop: React.FC<DevProps & { screenW?: number }> = ({ x, y, scale = 1, rx = 0, ry = 0, rz = 0, opacity = 1, sweepAt, children, shadow = 1, style, blur = 0 }) => {
  const SW = 1280, SH = 800, k = 0.62; // écran interne mis à l'échelle k
  const Wd = SW * k + 36, Hd = SH * k + 36;
  return (
    <div style={{ position: 'absolute', left: x - Wd / 2, top: y - Hd / 2, width: Wd, height: Hd + 40, perspective: 2600, opacity, filter: blur ? `blur(${blur}px)` : undefined, ...style }}>
      <div style={{ position: 'absolute', left: -40, right: -40, top: Hd + 10, height: 80, borderRadius: '50%', background: 'rgba(0,0,0,0.8)', filter: 'blur(40px)', opacity: shadow, transform: `scale(${scale})` }} />
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${scale}) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg)`, transformStyle: 'preserve-3d' }}>
        {/* capot */}
        <div style={{ position: 'absolute', left: 0, top: 0, width: Wd, height: Hd, borderRadius: 26, background: 'linear-gradient(150deg,#2f343c,#0e1014 50%,#22262d)', boxShadow: `0 50px 110px rgba(0,0,0,${0.6 * shadow}), inset 0 0 0 2px rgba(255,255,255,0.06)` }} />
        <div style={{ position: 'absolute', left: 18, top: 18, width: SW * k, height: SH * k, borderRadius: 10, overflow: 'hidden', background: '#fff' }}>
          <div style={{ width: SW, height: SH, transform: `scale(${k})`, transformOrigin: '0 0', fontFamily: TEXT }}>{children}</div>
          {sweepAt !== undefined && <LightSweep at={sweepAt} strength={0.18} />}
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(115deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.03) 30%, rgba(255,255,255,0) 50%)' }} />
        </div>
        {/* base */}
        <div style={{ position: 'absolute', left: -46, width: Wd + 92, top: Hd - 2, height: 30, borderRadius: '4px 4px 22px 22px', background: 'linear-gradient(180deg,#4a505a 0%,#262a31 40%,#121418 100%)', boxShadow: '0 18px 30px rgba(0,0,0,0.6)' }}>
          <div style={{ position: 'absolute', left: '50%', marginLeft: -70, width: 140, top: 0, height: 9, borderRadius: '0 0 10px 10px', background: '#15181d' }} />
        </div>
      </div>
    </div>
  );
};

/** Mention discrète sous les maquettes */
export const DemoTag: React.FC<{ x?: number; y: number; opacity?: number }> = ({ x = 540, y, opacity = 1 }) => (React.useContext(CoverCtx) ? null :
  <div style={{ position: 'absolute', left: x - 300, width: 600, top: y, textAlign: 'center', fontFamily: TEXT, fontWeight: 500, fontSize: 24, letterSpacing: 1.5, color: 'rgba(247,249,252,0.5)', opacity }}>
    Maquette de démonstration
  </div>
);
