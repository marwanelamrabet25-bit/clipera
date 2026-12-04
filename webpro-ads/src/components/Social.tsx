import React from 'react';
import { TEXT, TITLE, C } from '../theme';
import { IImage, IHash, IPlay, IText } from './Icons';
import { BISTROT_POSTS, PostTile } from './Mockups';

/** Écran « Nouvelle publication » vide (21:00), questions en surbrillance. */
export const PostEditor: React.FC<{ caret: boolean; hl?: { photo?: number; text?: number; tags?: number }; time?: string }> = ({ caret, hl = {}, time = '21:00' }) => {
  const ring = (v = 0) => ({ boxShadow: `0 0 0 ${v * 3}px rgba(0,168,255,${v * 0.8})` });
  return (
    <div style={{ width: 390, height: 844, background: '#0F1114', color: '#E9ECF1', fontFamily: TEXT, position: 'relative' }}>
      <div style={{ position: 'absolute', left: 28, top: 18, fontWeight: 600, fontSize: 16 }}>{time}</div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 64, display: 'flex', alignItems: 'center', padding: '0 20px' }}>
        <span style={{ fontSize: 16, opacity: 0.6 }}>Annuler</span>
        <span style={{ flex: 1, textAlign: 'center', fontWeight: 700, fontSize: 17 }}>Nouvelle publication</span>
        <span style={{ fontSize: 16, color: '#4A5260', fontWeight: 700 }}>Publier</span>
      </div>
      <div style={{ position: 'absolute', left: 20, right: 20, top: 112, height: 350, borderRadius: 18, border: '2px dashed #2E3440', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, color: '#5A6372', ...ring(hl.photo) }}>
        <IImage size={64} color="#5A6372" stroke={1.6} />
        <div style={{ fontSize: 16 }}>Ajouter une photo</div>
      </div>
      <div style={{ position: 'absolute', left: 20, right: 20, top: 486, height: 150, borderRadius: 14, background: '#171A1F', padding: 16, fontSize: 17, color: '#5A6372', ...ring(hl.text) }}>
        <span style={{ display: 'inline-block', width: 2, height: 20, verticalAlign: -4, background: C.light, opacity: caret ? 1 : 0, marginRight: 4 }} />Écrivez une légende…
      </div>
      <div style={{ position: 'absolute', left: 20, right: 20, top: 656, height: 60, borderRadius: 14, background: '#171A1F', padding: '0 16px', display: 'flex', alignItems: 'center', gap: 10, fontSize: 17, color: '#5A6372', ...ring(hl.tags) }}>
        <IHash size={22} color="#5A6372" /> Ajouter des hashtags
      </div>
    </div>
  );
};

/** Calendrier de publication (maquette) : les publications se placent une à une. */
const PLAN: { d: number; kind: 'photo' | 'reel' | 'text'; c: string }[] = [
  { d: 2, kind: 'photo', c: '#E9DCC8' }, { d: 4, kind: 'reel', c: '#2C1E1A' }, { d: 7, kind: 'text', c: '#1F2A24' }, { d: 9, kind: 'photo', c: '#C9D6CF' },
  { d: 11, kind: 'reel', c: '#22302A' }, { d: 14, kind: 'photo', c: '#F1E4D0' }, { d: 16, kind: 'text', c: '#3B2A22' }, { d: 18, kind: 'reel', c: '#2A2320' },
  { d: 21, kind: 'photo', c: '#E7C9A1' }, { d: 23, kind: 'photo', c: '#E9DCC8' }, { d: 25, kind: 'reel', c: '#2C1E1A' }, { d: 28, kind: 'text', c: '#1F2A24' }, { d: 30, kind: 'photo', c: '#C9D6CF' },
];
export const Calendar: React.FC<{ fill: (i: number) => number; w?: number }> = ({ fill, w = 780 }) => {
  const cell = (w - 48 - 6 * 8) / 7;
  const first = 1; // le 1er tombe un mardi (décalage 1)
  return (
    <div style={{ width: w, borderRadius: 34, padding: 24, background: 'linear-gradient(160deg, rgba(22,28,38,0.95), rgba(10,13,18,0.95))', border: '1.5px solid rgba(8,123,255,0.45)', boxShadow: '0 40px 90px rgba(0,0,0,0.6), 0 0 50px rgba(8,123,255,0.15)', fontFamily: TEXT, color: C.white }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 16 }}>
        <div style={{ fontFamily: TITLE, fontWeight: 800, fontSize: 40, letterSpacing: -1 }}>Calendrier</div>
        <div style={{ fontSize: 22, color: C.grey }}>Le Bistrot Exemple</div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(7, ${cell}px)`, gap: 8, fontSize: 18, color: C.grey, marginBottom: 8, textAlign: 'center' }}>
        {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, i) => <div key={i}>{d}</div>)}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(7, ${cell}px)`, gap: 8 }}>
        {Array.from({ length: 35 }).map((_, i) => {
          const day = i - first + 1;
          const valid = day >= 1 && day <= 31;
          const pi = PLAN.findIndex((p) => p.d === day);
          const p = pi >= 0 ? PLAN[pi] : null;
          const v = p ? fill(pi) : 0;
          return (
            <div key={i} style={{ height: cell * 0.92, borderRadius: 12, background: valid ? 'rgba(255,255,255,0.04)' : 'transparent', position: 'relative', overflow: 'hidden', border: valid ? '1px solid rgba(255,255,255,0.05)' : 'none' }}>
              {valid && <div style={{ position: 'absolute', left: 8, top: 6, fontSize: 15, color: 'rgba(247,249,252,0.5)' }}>{day}</div>}
              {p && v > 0 && (
                <div style={{ position: 'absolute', left: 6, right: 6, bottom: 6, top: 28, borderRadius: 8, background: p.c, transform: `translateY(${(1 - v) * -40}px) scale(${0.6 + 0.4 * v})`, opacity: Math.min(1, v * 1.6), display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: `0 0 0 2px ${C.blue}` }}>
                  {p.kind === 'reel' ? <IPlay size={22} color="#fff" /> : p.kind === 'text' ? <IText size={22} color="#F0B46A" /> : <IImage size={22} color="#5a3a22" />}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

/** Reel en lecture (contenu abstrait animé, sans visage). */
export const ReelScreen: React.FC<{ t: number }> = ({ t }) => (
  <div style={{ width: 390, height: 844, background: '#1a120e', position: 'relative', overflow: 'hidden', fontFamily: TEXT }}>
    <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at 50% 55%, #6b3c1f 0%, #2a1a12 55%, #120c09 100%)' }} />
    {/* assiette qui tourne doucement + vapeur */}
    <div style={{ position: 'absolute', left: 65, top: 300, width: 260, height: 260, borderRadius: '50%', background: '#FBF7F0', boxShadow: '0 30px 60px rgba(0,0,0,0.5)', transform: `rotate(${t * 20}deg) scale(${1 + Math.sin(t * 2) * 0.02})` }}>
      <div style={{ position: 'absolute', left: 60, top: 60, width: 140, height: 140, borderRadius: '50%', background: 'radial-gradient(circle at 40% 40%, #E8A15A, #8C3B22)' }} />
      <div style={{ position: 'absolute', left: 96, top: 80, width: 30, height: 18, borderRadius: 10, background: '#6FA36B' }} />
    </div>
    {[0, 1, 2].map((i) => (
      <div key={i} style={{ position: 'absolute', left: 150 + i * 40, top: 230 - ((t * 60 + i * 30) % 90), width: 16, height: 60, borderRadius: 10, background: 'rgba(255,255,255,0.18)', filter: 'blur(6px)', opacity: 1 - ((t * 60 + i * 30) % 90) / 90 }} />
    ))}
    <div style={{ position: 'absolute', left: 24, right: 24, top: 120, fontFamily: TITLE, fontWeight: 800, fontSize: 40, color: '#fff', lineHeight: 1.05, opacity: Math.min(1, t * 2) }}>Le plat<br />du jour</div>
    <div style={{ position: 'absolute', left: 22, bottom: 64, color: '#fff', fontWeight: 700, fontSize: 17 }}>Le Bistrot Exemple</div>
    <div style={{ position: 'absolute', left: 22, right: 22, bottom: 40, height: 4, borderRadius: 2, background: 'rgba(255,255,255,0.25)' }}>
      <div style={{ width: `${Math.min(100, t * 30)}%`, height: '100%', borderRadius: 2, background: '#fff' }} />
    </div>
    <div style={{ position: 'absolute', right: 18, top: 60 }}><IPlay size={28} color="#fff" /></div>
  </div>
);

export const VisualGrid: React.FC<{ reveal: (i: number) => number; size?: number }> = ({ reveal, size = 230 }) => (
  <div style={{ display: 'grid', gridTemplateColumns: `repeat(3, ${size}px)`, gap: 14 }}>
    {BISTROT_POSTS.map((p, i) => { const r = reveal(i); return <PostTile key={i} p={p} size={size} style={{ borderRadius: 22, opacity: Math.min(1, r * 1.5), transform: `translateY(${(1 - r) * 40}px) scale(${0.85 + 0.15 * r})`, boxShadow: '0 20px 40px rgba(0,0,0,0.45)' }} />; })}
  </div>
);
