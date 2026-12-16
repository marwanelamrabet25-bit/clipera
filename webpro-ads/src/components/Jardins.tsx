import React from 'react';
import { TEXT, TITLE } from '../theme';
import { IPhone, IClock, IPin, IMail, ICheck } from './Icons';

/* « Jardins Exemple » : paysagiste fictif (série 3). Illustrations en CSS, sans photo ni visage. */
export const J = { deep: '#1E3B2F', leaf: '#5E9A62', mint: '#DCE9DA', sand: '#F4F1EA', sun: '#E9B949', ink: '#1B2420', clay: '#C7865B', sky: '#CFE3EC' };

type P = { size?: number; color?: string; stroke?: number };
const S: React.FC<P & { children: React.ReactNode }> = ({ size = 40, color = 'currentColor', stroke = 2, children }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">{children}</svg>
);
// d'après Lucide (ISC)
export const ILeaf: React.FC<P> = (p) => <S {...p}><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" /><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" /></S>;
export const ISprout: React.FC<P> = (p) => <S {...p}><path d="M7 20h10" /><path d="M10 20c5.5-2.5.8-6.4 3-10" /><path d="M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8z" /><path d="M14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z" /></S>;
export const IFence: React.FC<P> = (p) => <S {...p}><path d="M4 3 2 5v15c0 .6.4 1 1 1h2c.6 0 1-.4 1-1V5Z" /><path d="M6 8h4" /><path d="M6 18h4" /><path d="m12 3-2 2v15c0 .6.4 1 1 1h2c.6 0 1-.4 1-1V5Z" /><path d="M14 8h4" /><path d="M14 18h4" /><path d="m20 3-2 2v15c0 .6.4 1 1 1h2c.6 0 1-.4 1-1V5Z" /></S>;

/** Illustration de jardin : ciel, collines, arbres, allée. variant 0..3 change la scène. */
export const GardenArt: React.FC<{ w: number; h: number; v?: number; r?: number }> = ({ w, h, v = 0, r = 0 }) => {
  const tree = (x: number, y: number, s: number, c: string) => (
    <>
      <div style={{ position: 'absolute', left: x - s * 0.05, top: y, width: s * 0.1, height: s * 0.55, background: '#6B4A33', borderRadius: s * 0.03 }} />
      <div style={{ position: 'absolute', left: x - s * 0.36, top: y - s * 0.6, width: s * 0.72, height: s * 0.72, borderRadius: '50%', background: `radial-gradient(circle at 35% 35%, ${c}, #2E5A3A)` }} />
    </>
  );
  const skies = [`linear-gradient(180deg, ${J.sky}, #EEF4EC)`, 'linear-gradient(180deg, #F6E3C6, #F4F1EA)', 'linear-gradient(180deg, #D6E6EF, #EAF1EC)', 'linear-gradient(180deg, #E7EFE1, #F4F1EA)'];
  return (
    <div style={{ position: 'relative', width: w, height: h, overflow: 'hidden', borderRadius: r, background: skies[v % 4] }}>
      <div style={{ position: 'absolute', left: w * (v % 2 ? 0.12 : 0.7), top: h * 0.12, width: h * 0.16, height: h * 0.16, borderRadius: '50%', background: J.sun, opacity: 0.9 }} />
      <div style={{ position: 'absolute', left: -w * 0.2, top: h * 0.5, width: w * 0.9, height: h * 0.8, borderRadius: '50%', background: '#9CC29A' }} />
      <div style={{ position: 'absolute', left: w * 0.35, top: h * 0.56, width: w * 0.95, height: h * 0.8, borderRadius: '50%', background: '#7FB07F' }} />
      <div style={{ position: 'absolute', left: -w * 0.1, top: h * 0.72, width: w * 1.2, height: h * 0.6, borderRadius: '50%', background: J.leaf }} />
      {v % 4 === 0 && <>{tree(w * 0.22, h * 0.5, h * 0.42, '#6FA86B')}{tree(w * 0.8, h * 0.56, h * 0.34, '#5E9A62')}</>}
      {v % 4 === 1 && <div style={{ position: 'absolute', left: w * 0.15, top: h * 0.66, width: w * 0.7, height: h * 0.14, borderRadius: 6, background: J.clay, boxShadow: `0 ${h * 0.03}px 0 #9E6743` }} />}
      {v % 4 === 1 && tree(w * 0.86, h * 0.5, h * 0.4, '#6FA86B')}
      {v % 4 === 2 && [0.18, 0.32, 0.46, 0.6, 0.74].map((x, i) => <div key={i} style={{ position: 'absolute', left: w * x, top: h * (0.7 + (i % 2) * 0.05), width: h * 0.1, height: h * 0.1, borderRadius: '50%', background: ['#E7A1B0', '#F2C14E', '#E7A1B0', '#C9A0DC', '#F2C14E'][i], boxShadow: `0 0 0 ${h * 0.02}px rgba(255,255,255,0.35)` }} />)}
      {v % 4 === 2 && tree(w * 0.5, h * 0.42, h * 0.38, '#6FA86B')}
      {v % 4 === 3 && <div style={{ position: 'absolute', left: w * 0.38, top: h * 0.62, width: w * 0.24, height: h * 0.5, background: '#D9CBB4', transform: 'perspective(200px) rotateX(55deg)', transformOrigin: 'top' }} />}
      {v % 4 === 3 && <>{tree(w * 0.18, h * 0.52, h * 0.36, '#5E9A62')}{tree(w * 0.84, h * 0.5, h * 0.4, '#6FA86B')}</>}
    </div>
  );
};

export type JHl = { head?: number; hero?: number; services?: number; real?: number; hours?: number; map?: number; call?: number; form?: number };
const ring = (v = 0) => ({ boxShadow: v > 0.01 ? `0 0 0 ${v * 5}px rgba(8,123,255,${v * 0.9}), 0 ${14 * v}px ${40 * v}px rgba(8,123,255,${v * 0.3})` : undefined });

/** Positions des sections dans la mise en page ordinateur (px de page, largeur 1280). */
export const JD = { H: 2470, hero: [80, 640], services: [640, 1050], real: [1050, 1470], infos: [1470, 1900], contact: [1900, 2370] };

/**
 * Site « Jardins Exemple », mise en page adaptée à la largeur : w ≥ 1000 ordinateur, 600–999 tablette, < 600 téléphone.
 * call : appui sur le bouton d'appel (0..1) ; form : remplissage du formulaire (0..1) ; sent : message envoyé (0..1).
 */
export const JardinsSite: React.FC<{ w: number; hl?: JHl; call?: number; form?: number; sent?: number }> = ({ w, hl = {}, call = 0, form = 0, sent = 0 }) => {
  const d = w >= 1000, t = w >= 600 && w < 1000, m = w < 600;
  const pad = d ? 64 : t ? 40 : 22;
  const h1 = d ? 64 : t ? 56 : 40;
  const msg = "Bonjour, j'ai un projet de terrasse…";
  const typed = msg.slice(0, Math.round(msg.length * Math.min(1, form * 1.25)));
  const services = [
    { i: ISprout, t: 'Création de jardins', s: 'Plans, plantations, gazon.' },
    { i: ILeaf, t: 'Entretien', s: 'Taille, tonte, saisons.' },
    { i: IFence, t: 'Terrasses & allées', s: 'Bois, pierre, pavés.' },
  ];
  return (
    <div style={{ width: w, background: J.sand, fontFamily: TEXT, color: J.ink, position: 'relative' }}>
      {/* en-tête */}
      <div style={{ height: d ? 80 : t ? 76 : 104, paddingTop: m ? 50 : 0, boxSizing: 'border-box', display: 'flex', alignItems: 'center', padding: `${m ? 50 : 0}px ${pad}px 0`, gap: 28, borderBottom: '1px solid #E3DED2', background: 'rgba(244,241,234,0.97)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: d ? 40 : 32, height: d ? 40 : 32, borderRadius: 12, background: J.deep, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ILeaf size={d ? 24 : 19} color={J.mint} stroke={2.2} /></div>
          <div style={{ fontFamily: TITLE, fontWeight: 800, fontSize: d ? 24 : t ? 22 : 18, letterSpacing: -0.4, color: J.deep }}>Jardins Exemple</div>
        </div>
        <div style={{ flex: 1 }} />
        {d && ['Services', 'Réalisations', 'Horaires', 'Contact'].map((s) => <div key={s} style={{ fontSize: 18, fontWeight: 500, opacity: 0.75 }}>{s}</div>)}
        {!m && <div style={{ display: 'flex', alignItems: 'center', gap: 9, background: J.deep, color: '#fff', padding: '12px 22px', borderRadius: 30, fontWeight: 600, fontSize: 17, ...ring(hl.head) }}><IPhone size={18} color="#fff" /> Appeler</div>}
        {m && <div style={{ width: 26, height: 2, background: J.ink, boxShadow: `0 7px 0 ${J.ink}, 0 -7px 0 ${J.ink}` }} />}
      </div>
      {/* héros */}
      <div style={{ display: 'flex', flexDirection: d ? 'row' : 'column-reverse', height: d ? 560 : undefined, boxSizing: 'border-box', alignItems: d ? 'center' : 'stretch', gap: d ? 56 : 24, padding: `${d ? 0 : 24}px ${pad}px ${d ? 0 : 30}px` }}>
        <div style={{ width: d ? 600 : undefined, flex: 'none', borderRadius: 24, padding: 12, margin: -12, ...ring(hl.hero) }}>
          <div style={{ fontSize: d ? 16 : 13, fontWeight: 700, letterSpacing: 3, color: J.leaf, textTransform: 'uppercase' }}>Paysagiste · Doubs</div>
          <div style={{ fontFamily: TITLE, fontWeight: 800, fontSize: h1, lineHeight: 1.02, letterSpacing: -2, margin: `${d ? 18 : 12}px 0 ${d ? 22 : 14}px`, color: J.deep }}>Votre jardin,<br />pensé avec soin.</div>
          <div style={{ fontSize: d ? 21 : 16, lineHeight: 1.5, opacity: 0.75 }}>Création, entretien et aménagements extérieurs.</div>
          <div style={{ display: 'flex', gap: 14, marginTop: d ? 32 : 20 }}>
            <div style={{ background: J.leaf, color: '#fff', padding: d ? '16px 28px' : '13px 20px', borderRadius: 34, fontWeight: 700, fontSize: d ? 18 : 15 }}>Nos réalisations</div>
            <div style={{ border: `2px solid ${J.deep}`, color: J.deep, padding: d ? '14px 26px' : '11px 18px', borderRadius: 34, fontWeight: 600, fontSize: d ? 18 : 15 }}>Nous contacter</div>
          </div>
        </div>
        <div style={{ flex: d ? 1 : undefined }}><GardenArt w={d ? w - pad * 2 - 656 : w - pad * 2} h={d ? 460 : t ? 360 : 230} v={0} r={26} /></div>
      </div>
      {/* services */}
      <div style={{ padding: `${d ? 36 : 22}px ${pad}px ${d ? 40 : 26}px`, height: d ? 410 : undefined, boxSizing: 'border-box' }}>
        <div style={{ fontFamily: TITLE, fontWeight: 800, fontSize: d ? 40 : 28, letterSpacing: -1, marginBottom: d ? 26 : 16, color: J.deep }}>Nos services</div>
        <div style={{ display: 'flex', flexDirection: m ? 'column' : 'row', gap: d ? 24 : 14, borderRadius: 26, padding: 10, margin: -10, ...ring(hl.services) }}>
          {services.map(({ i: I, t: tt, s }, k) => (
            <div key={k} style={{ flex: 1, background: '#fff', borderRadius: 22, padding: d ? '28px 26px' : '18px 18px', display: 'flex', flexDirection: m ? 'row' : 'column', alignItems: m ? 'center' : 'flex-start', gap: m ? 14 : 16, boxShadow: '0 6px 20px rgba(30,59,47,0.06)' }}>
              <div style={{ width: d ? 64 : 48, height: d ? 64 : 48, borderRadius: 18, background: J.mint, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><I size={d ? 34 : 26} color={J.deep} stroke={2} /></div>
              <div>
                <div style={{ fontWeight: 700, fontSize: d ? 23 : 17 }}>{tt}</div>
                <div style={{ fontSize: d ? 17 : 14, opacity: 0.65, marginTop: 6 }}>{s}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
      {/* réalisations */}
      <div style={{ padding: `${d ? 26 : 10}px ${pad}px ${d ? 40 : 26}px`, height: d ? 420 : undefined, boxSizing: 'border-box' }}>
        <div style={{ fontFamily: TITLE, fontWeight: 800, fontSize: d ? 40 : 28, letterSpacing: -1, marginBottom: d ? 26 : 16, color: J.deep }}>Nos réalisations</div>
        <div style={{ display: 'flex', gap: d ? 24 : 12, flexWrap: m ? 'wrap' : 'nowrap', borderRadius: 26, padding: 10, margin: -10, ...ring(hl.real) }}>
          {['Jardin paysager', 'Terrasse bois', 'Massif fleuri'].map((s, k) => (
            <div key={k} style={{ flex: m ? (k === 0 ? '1 1 100%' : '1 1 40%') : 1 }}>
              <GardenArt w={d ? Math.floor((w - pad * 2 - 48) / 3) : m ? (k === 0 ? w - pad * 2 : Math.floor((w - pad * 2 - 12) / 2)) : Math.floor((w - pad * 2 - 24) / 3)} h={d ? 220 : m ? (k === 0 ? 170 : 120) : 170} v={k + 1} r={18} />
              <div style={{ fontWeight: 700, fontSize: d ? 19 : 14, marginTop: 10 }}>{s}</div>
            </div>
          ))}
        </div>
      </div>
      {/* horaires + plan */}
      <div style={{ display: 'flex', flexDirection: d ? 'row' : 'column', gap: d ? 24 : 14, padding: `${d ? 20 : 8}px ${pad}px ${d ? 36 : 24}px`, height: d ? 430 : undefined, boxSizing: 'border-box' }}>
        <div style={{ flex: d ? '0 0 480px' : undefined, background: '#fff', borderRadius: 24, padding: d ? '30px 32px' : '20px 22px', boxShadow: '0 6px 20px rgba(30,59,47,0.06)', ...ring(hl.hours) }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontWeight: 700, fontSize: d ? 26 : 19, color: J.deep }}><IClock size={d ? 28 : 22} color={J.leaf} /> Horaires</div>
          {[['Lundi – vendredi', '8 h – 18 h'], ['Samedi', 'sur rendez-vous'], ['Dimanche', 'fermé']].map(([a, b]) => (
            <div key={a} style={{ display: 'flex', justifyContent: 'space-between', fontSize: d ? 20 : 15, marginTop: d ? 18 : 11, opacity: 0.8 }}><span>{a}</span><span style={{ fontWeight: 600 }}>{b}</span></div>
          ))}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: d ? 19 : 14, marginTop: d ? 26 : 14, opacity: 0.75 }}><IPin size={d ? 22 : 17} color={J.leaf} /> Adresse de l'entreprise, Doubs (25)</div>
        </div>
        <div style={{ flex: 1, height: d ? undefined : m ? 190 : 240, position: 'relative', borderRadius: 24, overflow: 'hidden', background: '#E9EEE6', ...ring(hl.map) }}>
          <svg width="100%" height="100%" viewBox="0 0 600 340" preserveAspectRatio="xMidYMid slice" style={{ position: 'absolute', inset: 0 }}>
            <path d="M-20 250 C 120 200, 220 290, 360 230 S 560 170, 640 210" stroke="#B9D3E0" strokeWidth="26" fill="none" />
            {[['M0 90 L600 120', 14], ['M120 -10 L180 360', 12], ['M330 -10 L300 360', 16], ['M0 300 L600 280', 10], ['M470 -10 L520 360', 9]].map(([dd, sw], k) => <path key={k} d={dd as string} stroke="#FFFFFF" strokeWidth={sw as number} fill="none" strokeLinecap="round" />)}
            {[[40, 140, 60, 50], [210, 150, 70, 40], [380, 40, 70, 60], [370, 160, 80, 40], [530, 140, 50, 70]].map(([x, y, ww, hh], k) => <rect key={k} x={x} y={y} width={ww} height={hh} rx="8" fill="#D9E3D4" />)}
            <rect x="200" y="20" width="90" height="55" rx="10" fill="#C8DCC2" />
          </svg>
          <div style={{ position: 'absolute', left: '50%', top: '44%', transform: 'translate(-50%, -100%)', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ background: J.deep, color: '#fff', fontWeight: 700, fontSize: d ? 17 : 13, padding: '7px 14px', borderRadius: 14, whiteSpace: 'nowrap' }}>Jardins Exemple</div>
            <IPin size={d ? 52 : 38} color={J.deep} stroke={2.4} />
          </div>
          <div style={{ position: 'absolute', right: 14, bottom: 10, fontSize: d ? 14 : 11, opacity: 0.55 }}>Plan indicatif</div>
        </div>
      </div>
      {/* contact */}
      <div style={{ display: 'flex', flexDirection: d ? 'row' : 'column', gap: d ? 40 : 18, padding: `${d ? 30 : 12}px ${pad}px ${d ? 40 : 30}px`, height: d ? 470 : undefined, boxSizing: 'border-box' }}>
        <div style={{ flex: d ? '0 0 470px' : undefined }}>
          <div style={{ fontFamily: TITLE, fontWeight: 800, fontSize: d ? 44 : 28, lineHeight: 1.05, letterSpacing: -1.2, color: J.deep }}>Parlons de<br />votre projet.</div>
          <div style={{ marginTop: d ? 26 : 16, display: 'inline-flex', alignItems: 'center', gap: 14, background: J.deep, color: '#fff', height: d ? 84 : 62, padding: d ? '0 40px' : '0 28px', borderRadius: 44, fontWeight: 700, fontSize: d ? 26 : 19, transform: `scale(${1 - call * 0.06})`, ...ring(hl.call) }}>
            <IPhone size={d ? 30 : 22} color="#fff" /> Appeler
          </div>
          <div style={{ marginTop: 16, display: 'flex', alignItems: 'center', gap: 10, fontSize: d ? 18 : 14, opacity: 0.7 }}><IMail size={d ? 20 : 16} color={J.leaf} /> Réponse par téléphone ou par e-mail</div>
        </div>
        <div style={{ flex: 1, background: '#fff', borderRadius: 24, padding: d ? '26px 28px' : '18px 18px', boxShadow: '0 6px 20px rgba(30,59,47,0.06)', ...ring(hl.form) }}>
          {['Nom', 'Téléphone'].map((ph) => <div key={ph} style={{ height: d ? 54 : 44, borderRadius: 14, border: '1.5px solid #E1DDD2', marginBottom: 12, display: 'flex', alignItems: 'center', padding: '0 16px', fontSize: d ? 17 : 14, color: '#9A9F98' }}>{ph}</div>)}
          <div style={{ height: d ? 96 : 76, borderRadius: 14, border: `1.5px solid ${form > 0 ? J.leaf : '#E1DDD2'}`, padding: '14px 16px', fontSize: d ? 17 : 14, color: form > 0 ? J.ink : '#9A9F98', boxSizing: 'border-box' }}>
            {form > 0 ? typed : 'Votre message'}{form > 0 && form < 0.8 && <span style={{ display: 'inline-block', width: 2, height: d ? 20 : 16, background: J.leaf, marginLeft: 2, verticalAlign: -3 }} />}
          </div>
          <div style={{ marginTop: 14, height: d ? 54 : 46, borderRadius: 27, background: sent > 0.5 ? J.leaf : J.deep, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, fontWeight: 700, fontSize: d ? 19 : 15 }}>
            {sent > 0.5 ? <><ICheck size={d ? 22 : 18} color="#fff" stroke={3} /> Message envoyé</> : 'Envoyer'}
          </div>
        </div>
      </div>
      <div style={{ height: 100, background: J.deep, color: J.mint, display: 'flex', alignItems: 'center', padding: `0 ${pad}px`, fontSize: d ? 16 : 13, gap: 10 }}><ILeaf size={18} color={J.mint} /> Jardins Exemple · Paysagiste · Doubs (25)</div>
    </div>
  );
};

/** Tablette : écran 768×1024 (CSS px) réduit à 0.5, châssis graphite. */
export const Tablet: React.FC<{ x: number; y: number; scale?: number; rx?: number; ry?: number; opacity?: number; blur?: number; children?: React.ReactNode }> = ({ x, y, scale = 1, rx = 0, ry = 0, opacity = 1, blur = 0, children }) => {
  const k = 0.5, SW = 768 * k, SH = 1024 * k, b = 18;
  const Wd = SW + b * 2, Hd = SH + b * 2;
  return (
    <div style={{ position: 'absolute', left: x - Wd / 2, top: y - Hd / 2, width: Wd, height: Hd, perspective: 2200, opacity, filter: blur ? `blur(${blur}px)` : undefined }}>
      <div style={{ position: 'absolute', left: 20, right: 20, bottom: -50, height: 80, borderRadius: '50%', background: 'rgba(0,0,0,0.75)', filter: 'blur(34px)', transform: `scale(${scale})` }} />
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${scale}) rotateX(${rx}deg) rotateY(${ry}deg)`, transformStyle: 'preserve-3d' }}>
        <div style={{ position: 'absolute', inset: 0, borderRadius: 34, background: 'linear-gradient(145deg,#3a3f48 0%,#15181d 40%,#0b0d10 65%,#2c3038 100%)', boxShadow: '0 50px 110px rgba(0,0,0,0.55), inset 0 0 0 2px rgba(255,255,255,0.07)' }} />
        <div style={{ position: 'absolute', left: b, top: b, width: SW, height: SH, borderRadius: 16, overflow: 'hidden', background: '#fff' }}>
          <div style={{ width: 768, height: 1024, transform: `scale(${k})`, transformOrigin: '0 0', overflow: 'hidden' }}>{children}</div>
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(118deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.02) 28%, rgba(255,255,255,0) 45%)', pointerEvents: 'none' }} />
        </div>
      </div>
    </div>
  );
};
