import React from 'react';
import { TEXT, TITLE } from '../theme';
import { LightSweep } from './Devices';

const B = { cream: '#FBF4E8', crust: '#C9853F', dark: '#2B1A0F', brown: '#5A3A22', gold: '#E2A75A', sand: '#F1E2CA' };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
type R = [number, number, number, number];
const mix = (d: R, m: R, t: number, kd: number, km: number): R => [lerp(d[0] * kd, m[0] * km, t), lerp(d[1] * kd, m[1] * km, t), lerp(d[2] * kd, m[2] * km, t), lerp(d[3] * kd, m[3] * km, t)];

/* ---------- illustrations vectorielles (pas de photos) ---------- */
export const Loaf: React.FC<{ w: number }> = ({ w }) => (
  <svg width={w} height={w * 0.62} viewBox="0 0 200 124">
    <defs><radialGradient id="lf" cx="40%" cy="30%" r="80%"><stop offset="0" stopColor="#E9B26B" /><stop offset="0.6" stopColor="#B86F2E" /><stop offset="1" stopColor="#7A4318" /></radialGradient></defs>
    <ellipse cx="100" cy="112" rx="86" ry="9" fill="rgba(60,30,10,0.25)" />
    <path d="M14 96 C 10 40, 60 12, 100 12 C 140 12, 190 40, 186 96 C 186 108, 14 108, 14 96 Z" fill="url(#lf)" />
    {[0, 1, 2].map((i) => <path key={i} d={`M${58 + i * 34} 36 C ${70 + i * 34} 52, ${72 + i * 34} 66, ${66 + i * 34} 84`} stroke="#F6D49A" strokeWidth="6" strokeLinecap="round" fill="none" opacity="0.85" />)}
  </svg>
);
export const Croissant: React.FC<{ w: number }> = ({ w }) => (
  <svg width={w} height={w * 0.6} viewBox="0 0 200 120">
    <defs><linearGradient id="cr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#F0BE70" /><stop offset="1" stopColor="#A9601F" /></linearGradient></defs>
    <ellipse cx="100" cy="108" rx="80" ry="8" fill="rgba(60,30,10,0.22)" />
    <path d="M20 84 C 30 30, 80 16, 100 16 C 120 16, 170 30, 180 84 C 160 70, 140 66, 130 70 C 120 58, 80 58, 70 70 C 60 66, 40 70, 20 84 Z" fill="url(#cr)" />
    {[60, 84, 116, 140].map((x, i) => <path key={i} d={`M${x} ${i < 2 ? 26 + i * 4 : 30 - (i - 2) * 4} C ${x + 6} 44, ${x + 4} 56, ${x} 66`} stroke="#7E4416" strokeWidth="3" fill="none" opacity="0.5" />)}
  </svg>
);
export const Baguette: React.FC<{ w: number }> = ({ w }) => (
  <svg width={w} height={w * 0.34} viewBox="0 0 220 75">
    <defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#EDB767" /><stop offset="1" stopColor="#9E5A1E" /></linearGradient></defs>
    <rect x="8" y="16" width="204" height="44" rx="22" fill="url(#bg)" transform="rotate(-6 110 38)" />
    {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M${40 + i * 34} 30 l 20 6`} stroke="#F7D9A3" strokeWidth="5" strokeLinecap="round" transform="rotate(-6 110 38)" />)}
  </svg>
);
const Wheat: React.FC<{ s: number; color?: string }> = ({ s, color = B.crust }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round"><path d="M12 22V8" /><path d="M12 8c-2-1-3-3-3-5 2 0 3 1.5 3 3 0-1.5 1-3 3-3 0 2-1 4-3 5zM12 13c-2.5 0-4-1.5-4.5-3.5 2 0 3.5.8 4.5 2 1-1.2 2.5-2 4.5-2-.5 2-2 3.5-4.5 3.5zM12 18c-2.5 0-4-1.5-4.5-3.5 2 0 3.5.8 4.5 2 1-1.2 2.5-2 4.5-2-.5 2-2 3.5-4.5 3.5z" /></svg>
);

export type BakeryReveal = { wire: number; identity: number; photos: number; services: number; text: number };

/** Le site se construit (reveal) et se réorganise de l'ordinateur (m=0) au mobile (m=1). Taille d'affichage en px. */
export const BakeryScreen: React.FC<{ m: number; r: BakeryReveal; kd: number; km: number }> = ({ m, r, kd, km }) => {
  const W = lerp(1280 * kd, 390 * km, m), Hh = lerp(800 * kd, 844 * km, m);
  const u = lerp(kd, km * 0.62, m); // échelle typographique (plus serrée sur mobile)
  const blocks: Record<string, R> = {
    nav: mix([0, 0, 1280, 76], [0, 46, 390, 58], m, kd, km),
    text: mix([64, 128, 560, 300], [20, 120, 350, 240], m, kd, km),
    img: mix([672, 112, 544, 330], [20, 376, 350, 170], m, kd, km),
    svc: mix([64, 470, 1152, 150], [20, 562, 350, 260], m, kd, km),
    gal: mix([64, 640, 1152, 140], [20, 840, 350, 110], m, kd, km),
  };
  const ghost = (on: number): React.CSSProperties => ({ border: `${2}px dashed rgba(8,123,255,${0.55 * r.wire * (1 - on)})`, borderRadius: 10 * u + 4 });
  const fill = (on: number): React.CSSProperties => ({ opacity: on, transform: `translateY(${(1 - on) * 24 * u}px) scale(${0.96 + 0.04 * on})` });
  const at = (k: string): React.CSSProperties => { const b = blocks[k]; return { position: 'absolute', left: b[0], top: b[1], width: b[2], height: b[3] }; };
  const textChars = 'Pains au levain, viennoiseries et commandes pour vos événements. Tout est préparé ici, chaque matin.';
  const n = Math.round(r.text * textChars.length);
  const svcCol = m > 0.5;
  return (
    <div style={{ position: 'relative', width: W, height: Hh, background: `rgba(251,244,232,${0.06 + 0.94 * r.identity})`, overflow: 'hidden', fontFamily: TEXT, color: B.dark }}>
      {/* barre de navigation : identité */}
      <div style={{ ...at('nav'), ...ghost(r.identity) }}>
        <div style={{ ...fill(r.identity), position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', padding: `0 ${22 * u + 10 * (1 - m)}px`, gap: 12 * u + 4, borderBottom: '1px solid #EADBC4', background: B.cream }}>
          <div style={{ width: 40 * u + 10, height: 40 * u + 10, borderRadius: '50%', background: B.dark, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Wheat s={26 * u + 6} color={B.gold} /></div>
          <div style={{ fontFamily: TITLE, fontWeight: 800, fontSize: 24 * u + 6, letterSpacing: -0.3 }}>Maison Exemple</div>
          <div style={{ flex: 1 }} />
          <div style={{ display: 'flex', gap: 26 * u, opacity: 1 - m, fontSize: 17 * u + 2, fontWeight: 500 }}>{['Nos pains', 'Services', 'La maison', 'Contact'].map((t) => <span key={t}>{t}</span>)}</div>
          <div style={{ display: 'flex', gap: 6, marginLeft: 16 * u }}>{[B.dark, B.crust, B.gold, B.sand].map((c, i) => <div key={i} style={{ width: 14 * u + 4, height: 14 * u + 4, borderRadius: '50%', background: c, border: '1.5px solid rgba(0,0,0,0.12)', transform: `scale(${Math.min(1, Math.max(0, r.identity * 4 - i * 0.5))})` }} />)}</div>
        </div>
      </div>
      {/* texte de présentation */}
      <div style={{ ...at('text'), ...ghost(Math.min(1, r.text * 3)) }}>
        <div style={{ position: 'absolute', inset: 0, opacity: Math.min(1, r.text * 4) }}>
          <div style={{ fontSize: 14 * u + 4, fontWeight: 700, letterSpacing: 3, color: B.crust, textTransform: 'uppercase' }}>Boulangerie · Doubs</div>
          <div style={{ fontFamily: TITLE, fontWeight: 800, fontSize: 60 * u + 8, lineHeight: 1.02, letterSpacing: -1.5, margin: `${10 * u}px 0 ${12 * u}px` }}>Le bon pain,<br />fait maison.</div>
          <div style={{ fontSize: 19 * u + 3, lineHeight: 1.45, opacity: 0.78 }}>{textChars.slice(0, n)}<span style={{ opacity: r.text < 1 ? 1 : 0, color: B.crust }}>|</span></div>
          <div style={{ display: 'inline-block', marginTop: 18 * u, background: B.dark, color: '#fff', padding: `${13 * u + 4}px ${24 * u + 6}px`, borderRadius: 40, fontWeight: 700, fontSize: 17 * u + 4, opacity: Math.max(0, r.text * 2 - 1) }}>Passer commande</div>
        </div>
      </div>
      {/* image principale : photos */}
      <div style={{ ...at('img'), ...ghost(r.photos) }}>
        <div style={{ ...fill(r.photos), position: 'absolute', inset: 0, borderRadius: 18 * u + 4, overflow: 'hidden', background: 'radial-gradient(ellipse at 30% 25%, #F7DDB3, #D9A262 55%, #A86A2F)' }}>
          <div style={{ position: 'absolute', left: '8%', bottom: '10%' }}><Loaf w={blocks.img[2] * 0.55} /></div>
          <div style={{ position: 'absolute', right: '6%', top: '14%', transform: 'rotate(8deg)' }}><Croissant w={blocks.img[2] * 0.36} /></div>
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(255,240,215,0.25), rgba(0,0,0,0) 40%)' }} />
        </div>
      </div>
      {/* services */}
      <div style={{ ...at('svc'), ...ghost(r.services) }}>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: svcCol ? 'column' : 'row', gap: 14 * u + 4 }}>
          {[['Pains au levain', Loaf], ['Viennoiseries', Croissant], ['Commandes', Baguette]].map(([t, Ill]: any, i) => {
            const on = Math.min(1, Math.max(0, r.services * 3 - i * 0.7));
            return (
              <div key={i} style={{ flex: 1, background: '#fff', borderRadius: 16 * u + 4, display: 'flex', alignItems: 'center', gap: 14 * u + 4, padding: `0 ${18 * u + 4}px`, boxShadow: '0 8px 24px rgba(90,58,34,0.12)', ...fill(on) }}>
                <div style={{ width: 70 * u + 22, height: 70 * u + 22, borderRadius: 14 * u + 4, background: B.sand, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Ill w={60 * u + 18} /></div>
                <div style={{ fontFamily: TITLE, fontWeight: 800, fontSize: 20 * u + 5, whiteSpace: 'nowrap' }}>{t}</div>
              </div>
            );
          })}
        </div>
      </div>
      {/* galerie : photos */}
      <div style={{ ...at('gal'), ...ghost(r.photos) }}>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', gap: 14 * u + 4, ...fill(Math.max(0, r.photos * 1.4 - 0.4)) }}>
          {['#F0D3A6', '#E3B47A', '#F6E3C4'].map((bg, i) => (
            <div key={i} style={{ flex: 1, borderRadius: 14 * u + 4, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
              {[<Baguette w={blocks.gal[2] * 0.24} />, <Loaf w={blocks.gal[2] * 0.18} />, <Croissant w={blocks.gal[2] * 0.2} />][i]}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/** Châssis qui se transforme d'ordinateur portable (m=0) en téléphone (m=1). */
export const MorphDevice: React.FC<{ x: number; y: number; m: number; scale?: number; rx?: number; ry?: number; opacity?: number; children: React.ReactNode; sweepAt?: number; kd: number; km: number }> = ({ x, y, m, scale = 1, rx = 0, ry = 0, opacity = 1, children, sweepAt, kd, km }) => {
  const sw = lerp(1280 * kd, 390 * km, m), sh = lerp(800 * kd, 844 * km, m);
  const bez = lerp(18, 20, m);
  const W = sw + bez * 2, H = sh + bez * 2;
  const ro = lerp(26, 72, m), ri = lerp(10, 54, m);
  return (
    <div style={{ position: 'absolute', left: x - W / 2, top: y - H / 2, width: W, height: H, perspective: 2400, opacity }}>
      <div style={{ position: 'absolute', left: W * 0.05, right: W * 0.05, bottom: -50, height: 80, borderRadius: '50%', background: 'rgba(0,0,0,0.75)', filter: 'blur(36px)' }} />
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${scale}) rotateX(${rx}deg) rotateY(${ry}deg)`, transformStyle: 'preserve-3d' }}>
        <div style={{ position: 'absolute', inset: 0, borderRadius: ro, background: 'linear-gradient(145deg,#3a3f48 0%,#15181d 35%,#0b0d10 60%,#2c3038 100%)', boxShadow: '0 60px 120px rgba(0,0,0,0.55), inset 0 0 0 2px rgba(255,255,255,0.07)' }} />
        <div style={{ position: 'absolute', left: bez, top: bez, width: sw, height: sh, borderRadius: ri, overflow: 'hidden', background: '#0B0D11' }}>
          {children}
          <div style={{ position: 'absolute', left: sw / 2 - 55, top: 14, width: 110, height: 32, borderRadius: 20, background: '#000', opacity: Math.max(0, m * 2 - 1) }} />
          {sweepAt !== undefined && <LightSweep at={sweepAt} />}
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(118deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.02) 28%, rgba(255,255,255,0) 45%)' }} />
        </div>
        {/* base d'ordinateur qui disparaît */}
        <div style={{ position: 'absolute', left: -46, width: W + 92, top: H - 2, height: 30, borderRadius: '4px 4px 22px 22px', background: 'linear-gradient(180deg,#4a505a 0%,#262a31 40%,#121418 100%)', opacity: 1 - Math.min(1, m * 2.5), transform: `scaleX(${1 - m * 0.6})` }} />
      </div>
    </div>
  );
};
