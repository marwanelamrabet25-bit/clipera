import React from 'react';
import { TEXT, TITLE } from '../theme';
import { IPhone, IPin, IClock, IPlay, IGrid, ISearch } from './Icons';

/* ---------- textures illustrées (pas de photos, pas de visages) ---------- */
export const wood = (hue = 28, light = 46, angle = 92) => ({
  background: `repeating-linear-gradient(${angle}deg, hsla(${hue},45%,${light - 8}%,0.55) 0px, hsla(${hue},45%,${light + 6}%,0.0) 6px, hsla(${hue},40%,${light - 14}%,0.35) 11px, hsla(${hue},45%,${light + 4}%,0) 19px),
   repeating-linear-gradient(${angle + 2}deg, hsla(${hue},50%,${light + 10}%,0.25) 0px, transparent 3px, transparent 37px),
   linear-gradient(${angle - 90}deg, hsl(${hue},48%,${light}%), hsl(${hue + 4},42%,${light - 10}%))`,
});
export const WoodPanel: React.FC<{ style?: React.CSSProperties; hue?: number; light?: number; angle?: number; children?: React.ReactNode }> = ({ style, hue, light, angle, children }) => (
  <div style={{ position: 'relative', overflow: 'hidden', ...wood(hue, light, angle), ...style }}>
    <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 30% 20%, rgba(255,240,220,0.35), rgba(0,0,0,0) 60%), linear-gradient(180deg, rgba(0,0,0,0) 50%, rgba(20,10,0,0.35))' }} />
    {children}
  </div>
);

/* ---------- Menuiserie Exemple : site ordinateur (1280×800) ---------- */
const M = { bg: '#F5F0E9', ink: '#22191200', dark: '#231A13', oak: '#B5793F', soft: '#E9E0D4', green: '#2F4A3A' };

export const MenuiserieDesktop: React.FC<{ scroll?: number }> = ({ scroll = 0 }) => (
  <div style={{ width: 1280, height: 800, background: M.bg, overflow: 'hidden', fontFamily: TEXT, color: M.dark, position: 'relative' }}>
    <div style={{ position: 'absolute', left: 0, top: 0, right: 0, height: 78, display: 'flex', alignItems: 'center', padding: '0 56px', gap: 40, background: 'rgba(245,240,233,0.96)', zIndex: 2, borderBottom: '1px solid #e4d9cb' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <div style={{ width: 36, height: 36, borderRadius: 8, ...wood(28, 40, 45) }} />
        <div style={{ fontFamily: TITLE, fontWeight: 800, fontSize: 22, letterSpacing: -0.3 }}>Menuiserie Exemple</div>
      </div>
      <div style={{ flex: 1 }} />
      {['Réalisations', 'Savoir-faire', 'Horaires', 'Contact'].map((t) => <div key={t} style={{ fontSize: 17, fontWeight: 500, opacity: 0.8 }}>{t}</div>)}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: M.dark, color: '#fff', padding: '12px 22px', borderRadius: 30, fontWeight: 600, fontSize: 17 }}><IPhone size={18} color="#fff" /> Appeler</div>
    </div>
    <div style={{ position: 'absolute', left: 0, right: 0, top: 78 - scroll }}>
      <div style={{ display: 'flex', height: 560, padding: '0 56px', alignItems: 'center', gap: 50 }}>
        <div style={{ width: 520 }}>
          <div style={{ fontSize: 15, fontWeight: 600, letterSpacing: 3, color: M.oak, textTransform: 'uppercase' }}>Menuisier · Doubs</div>
          <div style={{ fontFamily: TITLE, fontWeight: 800, fontSize: 66, lineHeight: 1.02, letterSpacing: -2, margin: '18px 0 22px' }}>Le bois,<br />sur mesure.</div>
          <div style={{ fontSize: 20, lineHeight: 1.5, opacity: 0.75, width: 460 }}>Agencements, escaliers et menuiseries intérieures, fabriqués avec soin.</div>
          <div style={{ display: 'flex', gap: 16, marginTop: 34 }}>
            <div style={{ background: M.oak, color: '#fff', padding: '16px 28px', borderRadius: 34, fontWeight: 700, fontSize: 18 }}>Voir les réalisations</div>
            <div style={{ border: `2px solid ${M.dark}`, padding: '14px 26px', borderRadius: 34, fontWeight: 600, fontSize: 18 }}>Nous contacter</div>
          </div>
        </div>
        <div style={{ flex: 1, height: 460, position: 'relative' }}>
          <WoodPanel style={{ position: 'absolute', left: 0, top: 0, width: 380, height: 460, borderRadius: 24 }} hue={30} light={50} />
          <WoodPanel style={{ position: 'absolute', right: 0, top: 40, width: 220, height: 200, borderRadius: 20 }} hue={22} light={36} angle={0} />
          <WoodPanel style={{ position: 'absolute', right: 0, bottom: 0, width: 220, height: 200, borderRadius: 20 }} hue={34} light={62} angle={45} />
        </div>
      </div>
      <div style={{ padding: '30px 56px' }}>
        <div style={{ fontFamily: TITLE, fontWeight: 800, fontSize: 36, letterSpacing: -1, marginBottom: 24 }}>Nos réalisations</div>
        <div style={{ display: 'flex', gap: 24 }}>
          {[[26, 44, 90], [32, 58, 0], [20, 34, 45]].map(([h, l, a], i) => (
            <div key={i} style={{ flex: 1 }}>
              <WoodPanel style={{ height: 220, borderRadius: 18 }} hue={h} light={l} angle={a} />
              <div style={{ fontWeight: 700, fontSize: 19, marginTop: 14 }}>{['Escalier chêne', 'Cuisine sur mesure', 'Bibliothèque murale'][i]}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  </div>
);

/* ---------- Menuiserie Exemple : site mobile (390×844) ---------- */
export const MenuiserieMobile: React.FC<{ scroll?: number; highlight?: { gallery?: number; hours?: number; call?: number } }> = ({ scroll = 0, highlight = {} }) => {
  const hl = (v = 0) => ({ boxShadow: `0 0 0 ${v * 4}px rgba(8,123,255,${v * 0.9}), 0 ${10 + v * 10}px ${20 + v * 20}px rgba(8,123,255,${v * 0.25})`, transform: `scale(${1 + v * 0.03})` });
  return (
    <div style={{ width: 390, height: 844, background: M.bg, overflow: 'hidden', fontFamily: TEXT, color: M.dark, position: 'relative' }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 104, paddingTop: 54, display: 'flex', alignItems: 'center', padding: '54px 22px 0', gap: 10, background: 'rgba(245,240,233,0.97)', zIndex: 2, borderBottom: '1px solid #e4d9cb' }}>
        <div style={{ width: 26, height: 26, borderRadius: 6, ...wood(28, 40, 45) }} />
        <div style={{ fontFamily: TITLE, fontWeight: 800, fontSize: 17 }}>Menuiserie Exemple</div>
        <div style={{ flex: 1 }} />
        <div style={{ width: 26, height: 2, background: M.dark, boxShadow: `0 7px 0 ${M.dark}, 0 -7px 0 ${M.dark}` }} />
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 104 - scroll, padding: '0 22px' }}>
        <WoodPanel style={{ height: 250, borderRadius: 22, marginTop: 18 }} hue={30} light={50} />
        <div style={{ fontFamily: TITLE, fontWeight: 800, fontSize: 38, lineHeight: 1.02, letterSpacing: -1.2, margin: '22px 0 10px' }}>Le bois,<br />sur mesure.</div>
        <div style={{ fontSize: 16, lineHeight: 1.45, opacity: 0.75 }}>Agencements, escaliers et menuiseries intérieures.</div>
        <div style={{ marginTop: 26, fontWeight: 800, fontFamily: TITLE, fontSize: 21 }}>Nos réalisations</div>
        <div style={{ display: 'flex', gap: 10, marginTop: 12, borderRadius: 18, padding: 4, ...hl(highlight.gallery) }}>
          {[[26, 44, 90], [32, 58, 0], [20, 34, 45]].map(([h, l, a], i) => <WoodPanel key={i} style={{ flex: 1, height: 104, borderRadius: 14 }} hue={h} light={l} angle={a} />)}
        </div>
        <div style={{ marginTop: 22, background: '#fff', borderRadius: 18, padding: '18px 20px', ...hl(highlight.hours) }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 700, fontSize: 18 }}><IClock size={22} color={M.oak} /> Horaires</div>
          {[['Lun – Ven', '8 h – 18 h'], ['Samedi', 'sur rendez-vous'], ['Dimanche', 'fermé']].map(([a, b]) => (
            <div key={a} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15, marginTop: 9, opacity: 0.8 }}><span>{a}</span><span>{b}</span></div>
          ))}
        </div>
        <div style={{ marginTop: 22, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, background: M.dark, color: '#fff', height: 64, borderRadius: 34, fontWeight: 700, fontSize: 19, ...hl(highlight.call) }}>
          <IPhone size={22} color="#fff" /> Appeler
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, opacity: 0.6, marginTop: 16, justifyContent: 'center' }}><IPin size={16} color={M.dark} /> Doubs (25)</div>
      </div>
    </div>
  );
};

/* ---------- Le Bistrot Exemple : profil réseau social (390×844), sans compteurs ---------- */
const plate = (bg: string, fg: string, label?: string, kind: 'plate' | 'glass' | 'text' | 'reel' = 'plate') => ({ bg, fg, label, kind });
export const BISTROT_POSTS = [
  plate('#1F2A24', '#E8C07A', 'Menu du jour', 'text'), plate('#E9DCC8', '#B4552F'), plate('#2C1E1A', '#D9A066', undefined, 'reel'),
  plate('#C9D6CF', '#2F4A3A', undefined, 'glass'), plate('#3B2A22', '#EBD9BC', 'Ce week-end', 'text'), plate('#F1E4D0', '#8C3B22'),
  plate('#22302A', '#9CC2A9', undefined, 'reel'), plate('#E7C9A1', '#4A2C1C', undefined, 'glass'), plate('#2A2320', '#F0B46A', 'Nouveau', 'text'),
];
export const PostTile: React.FC<{ p: (typeof BISTROT_POSTS)[number]; size: number; style?: React.CSSProperties }> = ({ p, size, style }) => (
  <div style={{ width: size, height: size, background: p.bg, position: 'relative', overflow: 'hidden', ...style }}>
    {p.kind === 'plate' && <>
      <div style={{ position: 'absolute', left: size * 0.18, top: size * 0.18, width: size * 0.64, height: size * 0.64, borderRadius: '50%', background: '#FBF7F0', boxShadow: '0 8px 20px rgba(0,0,0,0.25)' }} />
      <div style={{ position: 'absolute', left: size * 0.32, top: size * 0.32, width: size * 0.36, height: size * 0.36, borderRadius: '50%', background: `radial-gradient(circle at 40% 40%, ${p.fg}, #00000033)` }} />
    </>}
    {p.kind === 'glass' && <>
      <div style={{ position: 'absolute', left: size * 0.38, top: size * 0.16, width: size * 0.24, height: size * 0.42, borderRadius: `${size * 0.12}px ${size * 0.12}px ${size * 0.04}px ${size * 0.04}px`, background: `linear-gradient(180deg, rgba(255,255,255,0.5), ${p.fg})` }} />
      <div style={{ position: 'absolute', left: size * 0.49, top: size * 0.58, width: size * 0.02, height: size * 0.2, background: p.fg }} />
      <div style={{ position: 'absolute', left: size * 0.4, top: size * 0.78, width: size * 0.2, height: size * 0.03, borderRadius: 4, background: p.fg }} />
    </>}
    {p.kind === 'text' && <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', fontFamily: TITLE, fontWeight: 800, color: p.fg, fontSize: size * 0.15, lineHeight: 1.05, padding: size * 0.1 }}>{p.label}</div>}
    {p.kind === 'reel' && <>
      <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(circle at 50% 60%, ${p.fg}88, transparent 60%)` }} />
      <div style={{ position: 'absolute', right: size * 0.08, top: size * 0.08 }}><IPlay size={size * 0.16} color="#fff" stroke={2.4} /></div>
    </>}
  </div>
);

export const BistrotProfile: React.FC<{ reveal?: (i: number) => number; scroll?: number }> = ({ reveal = () => 1, scroll = 0 }) => (
  <div style={{ width: 390, height: 844, background: '#0F1114', color: '#F3F3F3', fontFamily: TEXT, position: 'relative', overflow: 'hidden' }}>
    <div style={{ position: 'absolute', left: 0, right: 0, top: 58 - scroll }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '6px 20px 0' }}>
        <div style={{ width: 84, height: 84, borderRadius: '50%', padding: 3, background: 'linear-gradient(135deg,#087BFF,#00A8FF)' }}>
          <div style={{ width: '100%', height: '100%', borderRadius: '50%', background: '#2A2320', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: TITLE, fontWeight: 800, fontSize: 26, color: '#F0B46A', border: '3px solid #0F1114' }}>BE</div>
        </div>
        <div>
          <div style={{ fontWeight: 700, fontSize: 20 }}>Le Bistrot Exemple</div>
          <div style={{ fontSize: 14, opacity: 0.6, marginTop: 4 }}>Cuisine maison · Doubs</div>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 10, padding: '18px 20px' }}>
        <div style={{ flex: 1, height: 40, borderRadius: 10, background: '#087BFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600, fontSize: 15 }}>Suivre</div>
        <div style={{ flex: 1, height: 40, borderRadius: 10, background: '#24272C', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600, fontSize: 15 }}>Message</div>
      </div>
      <div style={{ display: 'flex', borderTop: '1px solid #24272C', borderBottom: '1px solid #24272C', height: 46, alignItems: 'center', justifyContent: 'space-around' }}>
        <IGrid size={22} color="#fff" /><IPlay size={22} color="#888" />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 129px)', gap: 1.5 }}>
        {BISTROT_POSTS.map((p, i) => { const r = reveal(i); return <PostTile key={i} p={p} size={129} style={{ opacity: Math.min(1, r * 1.5), transform: `scale(${0.8 + 0.2 * r})` }} />; })}
      </div>
    </div>
  </div>
);

/* ---------- Écran de recherche neutre (aucune marque) ---------- */
export const SearchScreen: React.FC<{ query: string; caret: boolean; results: number; focus?: number; tap?: number }> = ({ query, caret, results, focus = 0, tap = 0 }) => (
  <div style={{ width: 390, height: 844, background: '#F4F6F9', fontFamily: TEXT, color: '#14171C', position: 'relative', overflow: 'hidden' }}>
    <div style={{ position: 'absolute', left: 18, right: 18, top: 70, height: 56, borderRadius: 28, background: '#fff', boxShadow: '0 6px 20px rgba(10,20,40,0.08)', display: 'flex', alignItems: 'center', gap: 12, padding: '0 20px' }}>
      <ISearch size={22} color="#5b6472" />
      <div style={{ fontSize: 18, fontWeight: 500 }}>{query}<span style={{ display: 'inline-block', width: 2, height: 22, marginLeft: 2, verticalAlign: -4, background: '#087BFF', opacity: caret ? 1 : 0 }} /></div>
    </div>
    <div style={{ position: 'absolute', left: 18, right: 18, top: 150 }}>
      {Array.from({ length: 4 }).map((_, i) => {
        const r = Math.max(0, Math.min(1, results * 4 - i));
        const isTarget = i === 2;
        return (
          <div key={i} style={{ background: '#fff', borderRadius: 18, padding: 18, marginBottom: 14, opacity: r * (isTarget ? 1 : 1 - focus * 0.55), transform: `translateY(${(1 - r) * 30}px) scale(${isTarget ? 1 + focus * 0.04 - tap * 0.02 : 1})`, boxShadow: isTarget ? `0 0 0 ${focus * 3}px #087BFF, 0 12px 30px rgba(8,123,255,${focus * 0.25})` : '0 4px 14px rgba(10,20,40,0.05)' }}>
            {isTarget && focus > 0.02 ? (
              <>
                <div style={{ fontSize: 13, color: '#5b6472' }}>Site internet</div>
                <div style={{ fontWeight: 700, fontSize: 19, margin: '4px 0 6px', color: '#0A57C2' }}>Menuiserie Exemple</div>
                <div style={{ fontSize: 14, color: '#5b6472' }}>Réalisations · Horaires · Contact</div>
              </>
            ) : (
              <>
                <div style={{ width: '38%', height: 11, borderRadius: 6, background: '#E3E7EE' }} />
                <div style={{ width: '72%', height: 15, borderRadius: 8, background: '#D5DBE4', margin: '10px 0' }} />
                <div style={{ width: '90%', height: 10, borderRadius: 6, background: '#E8EBF1' }} />
              </>
            )}
          </div>
        );
      })}
    </div>
  </div>
);
