import React from 'react';
import { useCurrentFrame } from 'remotion';
import { C, TEXT, TITLE } from '../theme';
import { spr, lerp, clamp } from '../lib/anim';
import { useOnScreen } from '../lib/timeline';
import { ICheck, IPhone, IClock, IPin, IMail, IMsg, IGrid, IPlay } from './Icons';

/* ======================= éléments d'interface communs (série 2) ======================= */

/** Verre sombre bordé de bleu (même matière que les pastilles de la série 1). */
export const glass = (o = 0.65): React.CSSProperties => ({
  background: 'linear-gradient(135deg, rgba(20,26,36,0.92), rgba(10,14,20,0.92))',
  border: `1.5px solid rgba(8,123,255,${o})`,
  boxShadow: '0 20px 50px rgba(0,0,0,0.55), 0 0 30px rgba(8,123,255,0.20)',
});

/** Pastille icône + libellé qui entre à ressort ; `done` remplace l'icône par une coche. */
export const Pill: React.FC<{
  x?: number; cx?: number; y: number; at: number; out?: number; icon: React.FC<any>; label: string; done?: number; side?: number; float?: number; size?: number;
}> = ({ x, cx, y, at, out = 1e9, icon: I, label, done = 0, side = 0, float = 0, size = 38 }) => {
  const frame = useCurrentFrame();
  useOnScreen(label, at, out);
  if (frame < at - 2) return null;
  const p = spr(frame, at, { damping: 14, stiffness: 150 });
  const o = lerp(frame, out, out + 16, 1, 0);
  if (o <= 0) return null;
  const h = size * 2.2;
  return (
    <div style={{
      position: 'absolute', left: cx !== undefined ? cx : x, top: y + Math.sin((frame + float * 50) / 40) * (float ? 7 : 0), height: h,
      padding: `0 ${size * 0.8}px 0 ${size * 0.47}px`, borderRadius: h / 2, display: 'flex', alignItems: 'center', gap: size * 0.37, whiteSpace: 'nowrap',
      ...glass(), opacity: clamp(p * 1.5) * o,
      transform: `${cx !== undefined ? 'translateX(-50%) ' : ''}translateX(${(1 - p) * 60 * side}px) translateY(${(1 - p) * (side ? 0 : 30)}px) scale(${0.85 + 0.15 * p})`,
      filter: `blur(${(1 - clamp(p * 1.5)) * 6}px)`,
    }}>
      <div style={{ width: size * 1.32, height: size * 1.32, borderRadius: size, background: done > 0.5 ? `linear-gradient(135deg, ${C.blue}, ${C.light})` : 'rgba(8,123,255,0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {done > 0.5 ? <ICheck size={size * 0.74} color="#fff" stroke={3} /> : <I size={size * 0.7} color={C.light} />}
      </div>
      <span style={{ fontFamily: TITLE, fontWeight: 800, fontSize: size, color: C.white }}>{label}</span>
    </div>
  );
};

/** Onde de tapotement (x, y dans le repère du parent). */
export const Ripple: React.FC<{ at: number; x: number; y: number; r?: number; color?: string }> = ({ at, x, y, r = 60, color = C.blue }) => {
  const frame = useCurrentFrame();
  const p = lerp(frame, at, at + 26, 0, 1);
  if (frame < at || p >= 1) return null;
  return <div style={{ position: 'absolute', left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: '50%', border: `3px solid ${color}`, transform: `scale(${0.3 + p})`, opacity: 1 - p, zIndex: 5, pointerEvents: 'none' }} />;
};

/** Doigt (cercle doux) qui se pose : position et pression 0..1. */
export const Touch: React.FC<{ x: number; y: number; o: number; press?: number }> = ({ x, y, o, press = 0 }) => (
  <div style={{ position: 'absolute', left: x - 34, top: y - 34, width: 68, height: 68, borderRadius: '50%', background: 'rgba(255,255,255,0.28)', border: '2px solid rgba(255,255,255,0.7)', boxShadow: '0 6px 20px rgba(0,0,0,0.35)', opacity: o, transform: `scale(${1 - press * 0.18})`, zIndex: 6, pointerEvents: 'none' }} />
);

/** Mention discrète (« Schéma indicatif », « Maquette de démonstration »…). */
export const Mention: React.FC<{ y: number; text: string; opacity?: number }> = ({ y, text, opacity = 1 }) => (
  <div style={{ position: 'absolute', left: 150, width: 780, top: y, textAlign: 'center', fontFamily: TEXT, fontWeight: 500, fontSize: 24, letterSpacing: 1.5, color: 'rgba(247,249,252,0.5)', opacity }}>{text}</div>
);

/* ======================= façade de boutique (illustration, fictive) ======================= */

const Product: React.FC<{ x: number; y: number; w: number; h: number; c: string; r?: number; lid?: string }> = ({ x, y, w, h, c, r = 6, lid }) => (
  <div style={{ position: 'absolute', left: x, top: y - h, width: w, height: h, borderRadius: r, background: c, boxShadow: 'inset -6px 0 0 rgba(0,0,0,0.12), 0 4px 8px rgba(0,0,0,0.2)' }}>
    {lid && <div style={{ position: 'absolute', left: -2, right: -2, top: -8, height: 10, borderRadius: 4, background: lid }} />}
  </div>
);

/**
 * Façade « Boutique Exemple » : enseigne, store rayé aux couleurs de la marque, vitrine, porte, rideau métallique.
 * shutter 0..1 (rideau baissé), light 0..1 (intérieur allumé), night 0..1. Taille 760×900.
 */
export const Storefront: React.FC<{ shutter: number; light: number; night: number; sign?: 'open' | 'closed'; children?: React.ReactNode; name?: string }> = ({ shutter, light, night, sign = 'open', children, name = 'Boutique Exemple' }) => {
  const wall = night > 0.5 ? ['#262B33', '#171A20'] : ['#E8E1D6', '#D6CDBF'];
  const winBg = `linear-gradient(180deg, rgba(255,214,150,${0.18 + light * 0.62}) 0%, rgba(255,190,120,${0.1 + light * 0.45}) 100%)`;
  const W = 760, H = 900, top = 250, bottom = 840; // zone vitrine + porte
  return (
    <div style={{ position: 'relative', width: W, height: H }}>
      {/* mur */}
      <div style={{ position: 'absolute', inset: 0, borderRadius: '30px 30px 8px 8px', background: `linear-gradient(180deg, ${wall[0]}, ${wall[1]})`, boxShadow: '0 50px 100px rgba(0,0,0,0.6)', overflow: 'hidden' }}>
        {/* joints de pierre */}
        <div style={{ position: 'absolute', inset: 0, opacity: 0.18, background: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.5) 0 2px, transparent 2px 64px)' }} />
      </div>
      {/* enseigne */}
      <div style={{ position: 'absolute', left: 60, right: 60, top: 40, height: 110, borderRadius: 14, background: '#111419', boxShadow: `0 10px 30px rgba(0,0,0,0.5), 0 0 ${40 * light}px rgba(255,200,120,${0.25 * light})`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ fontFamily: TITLE, fontWeight: 800, fontSize: 54, letterSpacing: -1, color: '#F3E7D3', textShadow: `0 0 ${24 * light}px rgba(255,210,150,${0.7 * light})` }}>{name}</div>
      </div>
      {/* lampes col de cygne */}
      {[170, 380, 590].map((x) => (
        <div key={x} style={{ position: 'absolute', left: x - 20, top: 16, width: 40, height: 22, borderRadius: '0 0 20px 20px', background: '#0b0d10' }}>
          <div style={{ position: 'absolute', left: -60, top: 18, width: 160, height: 120, background: `radial-gradient(ellipse at 50% 0%, rgba(255,214,150,${0.45 * light}), rgba(255,214,150,0) 70%)` }} />
        </div>
      ))}
      {/* store rayé */}
      <div style={{ position: 'absolute', left: 30, right: 30, top: 170, height: 66, borderRadius: '8px 8px 0 0', background: `repeating-linear-gradient(90deg, ${C.blue} 0 46px, #F7F9FC 46px 92px)`, boxShadow: '0 14px 20px rgba(0,0,0,0.35)', filter: `brightness(${night > 0.5 ? 0.55 + light * 0.25 : 1})` }}>
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: -16, height: 18, background: `radial-gradient(circle at 23px 0, ${C.blue} 22px, transparent 23px) 0 0 / 92px 18px repeat-x, radial-gradient(circle at 69px 0, #F7F9FC 22px, transparent 23px) 0 0 / 92px 18px repeat-x`, filter: 'drop-shadow(0 4px 4px rgba(0,0,0,0.3))' }} />
      </div>
      {/* vitrine */}
      <div style={{ position: 'absolute', left: 50, top, width: 440, height: bottom - top - 60, borderRadius: 10, background: winBg, border: '10px solid #111419', overflow: 'hidden', boxShadow: `inset 0 0 60px rgba(0,0,0,0.35)` }}>
        {children ?? (<>
          {[210, 400].map((y) => <div key={y} style={{ position: 'absolute', left: 16, right: 16, top: y, height: 10, borderRadius: 3, background: '#5A3E2A' }} />)}
          <Product x={36} y={210} w={60} h={90} c="#C8553D" lid="#7A2E20" /><Product x={112} y={210} w={70} h={60} c="#E9C46A" r={30} />
          <Product x={200} y={210} w={50} h={120} c="#2A9D8F" lid="#1B5E56" /><Product x={268} y={210} w={92} h={70} c="#F4F1EA" r={10} />
          <Product x={40} y={400} w={110} h={80} c="#264653" r={10} /><Product x={170} y={400} w={56} h={100} c="#E76F51" lid="#8E3B26" />
          <Product x={246} y={400} w={70} h={70} c="#F2E2C4" r={35} /><Product x={330} y={400} w={52} h={110} c="#8AB17D" lid="#4E6B44" />
        </>)}
        {/* reflet */}
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(115deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.04) 30%, rgba(255,255,255,0) 50%)' }} />
      </div>
      {/* porte */}
      <div style={{ position: 'absolute', left: 520, top, width: 190, height: bottom - top, borderRadius: '10px 10px 0 0', background: '#111419', padding: 12, boxSizing: 'border-box' }}>
        <div style={{ position: 'absolute', left: 14, right: 14, top: 14, bottom: 60, borderRadius: 6, background: winBg }}>
          <div style={{ position: 'absolute', left: 30, right: 30, top: 70, height: 56, borderRadius: 8, background: '#F7F2E8', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: TITLE, fontWeight: 800, fontSize: 22, color: sign === 'open' ? '#2F7A4A' : '#B23A2E', boxShadow: '0 6px 12px rgba(0,0,0,0.3)' }}>{sign === 'open' ? 'Ouvert' : 'Fermé'}</div>
          <div style={{ position: 'absolute', left: 64, top: 40, width: 2, height: 32, background: '#8a8f99' }} /><div style={{ position: 'absolute', right: 64, top: 40, width: 2, height: 32, background: '#8a8f99' }} />
        </div>
        <div style={{ position: 'absolute', right: 26, top: 300, width: 12, height: 60, borderRadius: 6, background: '#C9A86A' }} />
      </div>
      {/* trottoir */}
      <div style={{ position: 'absolute', left: -40, right: -40, top: bottom, height: H - bottom + 10, background: night > 0.5 ? '#121419' : '#BDB5A8', borderRadius: 6 }} />
      {/* rideau métallique */}
      {shutter > 0 && (
        <div style={{ position: 'absolute', left: 40, right: 40, top: top - 16, height: (bottom - top + 16) * shutter, overflow: 'hidden', borderRadius: '6px 6px 0 0', boxShadow: '0 12px 30px rgba(0,0,0,0.45)' }}>
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: bottom - top + 16, background: 'repeating-linear-gradient(180deg, #8E949D 0 4px, #B9BEC6 4px 18px, #737982 18px 22px)' }} />
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 18, background: 'linear-gradient(180deg, #5D636B, #3E434A)' }} />
        </div>
      )}
      <div style={{ position: 'absolute', left: 30, right: 30, top: top - 24, height: 14, borderRadius: 7, background: '#3B4048' }} />
    </div>
  );
};

/* ======================= site mobile « Boutique Exemple » (390×844) ======================= */
const S = { bg: '#FAF7F2', ink: '#1E2229', accent: '#C8553D', soft: '#EFE8DD' };
export const ShopMobile: React.FC<{ hl?: { services?: number; hours?: number; contact?: number }; scroll?: number; night?: boolean }> = ({ hl = {}, scroll = 0, night }) => {
  const ring = (v = 0) => ({ boxShadow: `0 0 0 ${v * 4}px rgba(8,123,255,${v * 0.9}), 0 ${10 + v * 10}px ${20 + v * 20}px rgba(8,123,255,${v * 0.25})`, transform: `scale(${1 + v * 0.03})` });
  return (
    <div style={{ width: 390, height: 844, background: S.bg, color: S.ink, fontFamily: TEXT, position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 104, display: 'flex', alignItems: 'center', padding: '54px 22px 0', gap: 10, background: 'rgba(250,247,242,0.97)', zIndex: 2, borderBottom: '1px solid #E8DFD2' }}>
        <div style={{ width: 28, height: 28, borderRadius: 8, background: S.accent, color: '#fff', fontFamily: TITLE, fontWeight: 800, fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>BE</div>
        <div style={{ fontFamily: TITLE, fontWeight: 800, fontSize: 17 }}>Boutique Exemple</div>
        <div style={{ flex: 1 }} />
        <div style={{ width: 24, height: 2, background: S.ink, boxShadow: `0 7px 0 ${S.ink}, 0 -7px 0 ${S.ink}` }} />
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 104 - scroll, padding: '0 22px' }}>
        <div style={{ marginTop: 18, height: 190, borderRadius: 22, overflow: 'hidden', position: 'relative', background: 'linear-gradient(160deg, #F2D7B6, #E3B184)' }}>
          {[['#C8553D', 40, 70, 40], ['#2A9D8F', 100, 100, 36], ['#E9C46A', 170, 60, 50], ['#264653', 240, 90, 44], ['#E76F51', 300, 76, 36]].map(([c, x, h, w], i) => (
            <div key={i} style={{ position: 'absolute', left: x as number, bottom: 30, width: w as number, height: h as number, borderRadius: 8, background: c as string, boxShadow: '0 6px 12px rgba(0,0,0,0.18)' }} />
          ))}
          <div style={{ position: 'absolute', left: 20, right: 20, bottom: 22, height: 8, borderRadius: 4, background: '#6B4A33' }} />
          {night && <div style={{ position: 'absolute', right: 16, top: 14, padding: '6px 12px', borderRadius: 16, background: 'rgba(17,20,25,0.85)', color: '#fff', fontSize: 13, fontWeight: 600 }}>Site accessible 24 h/24</div>}
        </div>
        <div style={{ fontFamily: TITLE, fontWeight: 800, fontSize: 32, lineHeight: 1.04, letterSpacing: -1, margin: '18px 0 6px' }}>Produits locaux<br />et idées cadeaux.</div>
        <div style={{ fontSize: 15, opacity: 0.7 }}>Épicerie fine · Doubs</div>
        <div style={{ marginTop: 18, background: '#fff', borderRadius: 18, padding: '14px 18px', ...ring(hl.services) }}>
          <div style={{ fontWeight: 700, fontSize: 17, marginBottom: 8 }}>Nos services</div>
          {['Paniers garnis', 'Retrait en boutique', 'Cartes cadeaux'].map((t) => (
            <div key={t} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 15, padding: '5px 0', opacity: 0.85 }}><div style={{ width: 8, height: 8, borderRadius: 4, background: S.accent }} />{t}</div>
          ))}
        </div>
        <div style={{ marginTop: 14, background: '#fff', borderRadius: 18, padding: '14px 18px', ...ring(hl.hours) }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 700, fontSize: 17 }}><IClock size={20} color={S.accent} /> Horaires</div>
          {[['Mar – Sam', '9 h – 19 h'], ['Dimanche', '9 h – 12 h'], ['Lundi', 'fermé']].map(([a, b]) => (
            <div key={a} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15, marginTop: 7, opacity: 0.8 }}><span>{a}</span><span>{b}</span></div>
          ))}
        </div>
        <div style={{ marginTop: 14, display: 'flex', gap: 10, ...ring(hl.contact), borderRadius: 30 }}>
          <div style={{ flex: 1, height: 58, borderRadius: 30, background: S.ink, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, fontWeight: 700, fontSize: 17 }}><IPhone size={20} color="#fff" /> Appeler</div>
          <div style={{ width: 58, height: 58, borderRadius: 30, background: S.soft, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><IMail size={22} color={S.ink} /></div>
          <div style={{ width: 58, height: 58, borderRadius: 30, background: S.soft, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><IPin size={22} color={S.ink} /></div>
        </div>
      </div>
    </div>
  );
};

/* ======================= écran d'appel (sans visage) ======================= */
export const CallScreen: React.FC<{ secs: number; name: string; initials: string; connected: number }> = ({ secs, name, initials, connected }) => {
  const s = Math.max(0, Math.floor(secs));
  const pulse = (secs * 1.2) % 1;
  return (
    <div style={{ width: 390, height: 844, position: 'relative', overflow: 'hidden', fontFamily: TEXT, color: '#fff', background: 'linear-gradient(180deg, #1B2533 0%, #0E1219 70%)' }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 150, textAlign: 'center' }}>
        <div style={{ position: 'relative', width: 128, height: 128, margin: '0 auto' }}>
          {connected < 0.5 && <div style={{ position: 'absolute', inset: -20, borderRadius: '50%', border: `3px solid ${C.light}`, transform: `scale(${0.8 + pulse * 0.5})`, opacity: 1 - pulse }} />}
          <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: 'linear-gradient(135deg, #3A4352, #232A35)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: TITLE, fontWeight: 800, fontSize: 44, color: '#E9ECF1' }}>{initials}</div>
        </div>
        <div style={{ fontWeight: 700, fontSize: 28, marginTop: 26 }}>{name}</div>
        <div style={{ fontSize: 18, marginTop: 8, color: connected > 0.5 ? '#7BE3A0' : 'rgba(255,255,255,0.6)', fontVariantNumeric: 'tabular-nums' }}>
          {connected > 0.5 ? `En ligne · 00:${String(s).padStart(2, '0')}` : 'Appel…'}
        </div>
      </div>
      <div style={{ position: 'absolute', left: 50, right: 50, top: 470, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', rowGap: 26, justifyItems: 'center' }}>
        {['Silence', 'Clavier', 'Haut-parleur'].map((t) => (
          <div key={t} style={{ textAlign: 'center' }}>
            <div style={{ width: 72, height: 72, borderRadius: '50%', background: 'rgba(255,255,255,0.12)', margin: '0 auto' }} />
            <div style={{ fontSize: 13, marginTop: 8, opacity: 0.7 }}>{t}</div>
          </div>
        ))}
      </div>
      <div style={{ position: 'absolute', left: 195 - 38, top: 680, width: 76, height: 76, borderRadius: '50%', background: '#E5484D', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 10px 24px rgba(229,72,77,0.4)' }}>
        <div style={{ transform: 'rotate(135deg)' }}><IPhone size={32} color="#fff" stroke={2.2} /></div>
      </div>
    </div>
  );
};

/* ======================= ancien site (volontairement daté, fictif) ======================= */
export const OldSiteMobile: React.FC<{ name?: string }> = ({ name = 'Menuiserie Exemple' }) => (
  <div style={{ width: 390, height: 844, background: '#D9D6CF', fontFamily: "'Times New Roman', Times, serif", color: '#222', position: 'relative', overflow: 'hidden' }}>
    <div style={{ position: 'absolute', left: 0, right: 0, top: 50, height: 70, background: 'linear-gradient(180deg, #6E7F96, #4B5A70)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FFF6C9', fontSize: 25, fontWeight: 700, letterSpacing: 1, textShadow: '2px 2px 0 #222', borderBottom: '3px ridge #999' }}>
      ~ {name} ~
    </div>
    <div style={{ position: 'absolute', left: 0, right: 0, top: 120, height: 26, background: '#FFFFCC', borderBottom: '1px solid #999', fontSize: 13, display: 'flex', alignItems: 'center', gap: 8, padding: '0 6px', whiteSpace: 'nowrap', overflow: 'hidden', color: '#0000EE', textDecoration: 'underline' }}>
      <span>Accueil</span>|<span>Qui sommes-nous</span>|<span>Nos produits</span>|<span>Plan</span>|<span>Liens</span>|<span>Contact</span>
    </div>
    <div style={{ position: 'absolute', left: 8, right: 8, top: 156, fontSize: 12.5, lineHeight: 1.25 }}>
      <div style={{ color: '#B00000', fontWeight: 700, fontSize: 18, textAlign: 'center', marginBottom: 6 }}>Bienvenue sur notre site !!!</div>
      <div style={{ display: 'flex', gap: 6 }}>
        <div style={{ width: 120, height: 96, flex: 'none', background: 'linear-gradient(135deg, #9b8a73, #6d5c48)', border: '2px inset #aaa', imageRendering: 'pixelated', filter: 'blur(1.2px) saturate(0.6)' }} />
        <div>Nous réalisons tous travaux de menuiserie. Pour plus de renseignements cliquez <span style={{ color: '#0000EE', textDecoration: 'underline' }}>ici</span>. Pour nous contacter merci de consulter la page contact ou de nous téléphoner aux horaires habituels.</div>
      </div>
      <div style={{ marginTop: 10, border: '1px solid #888', background: '#EEE', padding: 6, fontSize: 11.5 }}>
        <b>Horaires :</b> voir rubrique horaires · <b>Adresse :</b> voir plan d'accès · <b>Tél :</b> voir page contact
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 4, marginTop: 10 }}>
        {Array.from({ length: 8 }).map((_, i) => <div key={i} style={{ height: 70, background: ['#8f7c66', '#a69276', '#7d6c59', '#b3a088'][i % 4], border: '1px solid #666', filter: 'blur(1px) saturate(0.5)' }} />)}
      </div>
      <div style={{ marginTop: 10, textAlign: 'center', fontSize: 11 }}>Site optimisé pour une résolution 1024×768</div>
      <div style={{ marginTop: 6, display: 'flex', justifyContent: 'center', gap: 6 }}>
        {['#3B5998', '#E1E1E1', '#C0C0C0'].map((c, i) => <div key={i} style={{ width: 70, height: 22, background: c, border: '2px outset #ddd' }} />)}
      </div>
    </div>
  </div>
);

/* ======================= profil réseau social générique (390×844), sans compteurs ======================= */
export const ProfileScreen: React.FC<{
  name: string; sub: string; initials: string; avatarBg: string; avatarFg: string;
  tiles: ((size: number) => React.ReactNode)[]; reveal?: (i: number) => number; scroll?: number; stories?: { label: string; c: string }[]; storyHl?: number;
}> = ({ name, sub, initials, avatarBg, avatarFg, tiles, reveal = () => 1, scroll = 0, stories, storyHl = 0 }) => (
  <div style={{ width: 390, height: 844, background: '#0F1114', color: '#F3F3F3', fontFamily: TEXT, position: 'relative', overflow: 'hidden' }}>
    <div style={{ position: 'absolute', left: 0, right: 0, top: 58 - scroll }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '6px 20px 0' }}>
        <div style={{ width: 84, height: 84, borderRadius: '50%', padding: 3, background: 'linear-gradient(135deg,#087BFF,#00A8FF)' }}>
          <div style={{ width: '100%', height: '100%', borderRadius: '50%', background: avatarBg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: TITLE, fontWeight: 800, fontSize: 26, color: avatarFg, border: '3px solid #0F1114' }}>{initials}</div>
        </div>
        <div>
          <div style={{ fontWeight: 700, fontSize: 20 }}>{name}</div>
          <div style={{ fontSize: 14, opacity: 0.6, marginTop: 4 }}>{sub}</div>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 10, padding: '16px 20px' }}>
        <div style={{ flex: 1, height: 40, borderRadius: 10, background: '#087BFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600, fontSize: 15 }}>Suivre</div>
        <div style={{ flex: 1, height: 40, borderRadius: 10, background: '#24272C', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontWeight: 600, fontSize: 15 }}><IMsg size={16} color="#fff" /> Message</div>
      </div>
      {stories && (
        <div style={{ display: 'flex', gap: 14, padding: '0 20px 14px' }}>
          {stories.map((s, i) => {
            const on = clamp(storyHl * stories.length - i);
            return (
              <div key={i} style={{ textAlign: 'center', width: 70 }}>
                <div style={{ width: 66, height: 66, borderRadius: '50%', padding: 3, background: on > 0.5 ? 'linear-gradient(135deg,#087BFF,#00A8FF)' : '#2A2E35', transform: `scale(${1 + on * 0.06})` }}>
                  <div style={{ width: '100%', height: '100%', borderRadius: '50%', background: s.c, border: '3px solid #0F1114' }} />
                </div>
                <div style={{ fontSize: 11.5, marginTop: 6, opacity: 0.8, whiteSpace: 'nowrap' }}>{s.label}</div>
              </div>
            );
          })}
        </div>
      )}
      <div style={{ display: 'flex', borderTop: '1px solid #24272C', borderBottom: '1px solid #24272C', height: 46, alignItems: 'center', justifyContent: 'space-around' }}>
        <IGrid size={22} color="#fff" /><IPlay size={22} color="#888" />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 129px)', gap: 1.5 }}>
        {tiles.map((t, i) => { const r = reveal(i); return <div key={i} style={{ width: 129, height: 129, overflow: 'hidden', opacity: Math.min(1, r * 1.5), transform: `scale(${0.8 + 0.2 * r})` }}>{t(129)}</div>; })}
      </div>
    </div>
  </div>
);
