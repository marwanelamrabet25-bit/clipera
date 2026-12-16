import React from 'react';
import { useCurrentFrame } from 'remotion';
import tlData from '../../data/timeline/w11.json';
import { Shell } from '../components/Shell';
import { Background } from '../components/Background';
import { Kinetic } from '../components/Kinetic';
import { Phone, Laptop, DemoTag } from '../components/Devices';
import { WoodPanel } from '../components/Mockups';
import { EndCard } from '../components/EndCard';
import { LogoReveal } from '../components/Logo';
import { glass, Pill, ProfileScreen } from '../components/Kit2';
import { IHammer, IBolt, IWrench, ITrowel, IBrick, IShare } from '../components/Icons';
import { useTL, Timeline } from '../lib/timeline';
import { spr, lerp, inOut, easeInOut, clamp } from '../lib/anim';
import { C, TEXT, TITLE } from '../theme';

/* ---------- 4 illustrations de chantiers (fictives), dessinées à la taille s ---------- */
const Illus: React.FC<{ k: number; s: number }> = ({ k, s }) => {
  const box: React.CSSProperties = { width: s, height: s, position: 'relative', overflow: 'hidden' };
  if (k === 0) // menuiserie : escalier bois
    return (
      <div style={{ ...box, background: '#EFE7DC' }}>
        {[0, 1, 2, 3, 4].map((i) => (
          <WoodPanel key={i} style={{ position: 'absolute', left: s * (0.1 + i * 0.16), top: s * (0.78 - i * 0.14), width: s * (0.9 - i * 0.16), height: s * 0.1, borderRadius: s * 0.012, boxShadow: '0 3px 6px rgba(0,0,0,0.25)' }} hue={28} light={44 + i * 3} angle={0} />
        ))}
        <div style={{ position: 'absolute', left: s * 0.16, top: s * 0.12, width: s * 0.03, height: s * 0.72, background: '#8A5A33', borderRadius: 3, transform: 'rotate(-38deg)', transformOrigin: 'bottom left' }} />
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: s * 0.12, background: '#D9CDBE' }} />
      </div>
    );
  if (k === 1) // électricité : tableau
    return (
      <div style={{ ...box, background: '#2A3038' }}>
        <div style={{ position: 'absolute', left: s * 0.14, top: s * 0.14, width: s * 0.72, height: s * 0.72, borderRadius: s * 0.04, background: '#EDEFF2', boxShadow: '0 8px 18px rgba(0,0,0,0.45)' }}>
          {[0, 1, 2].map((r) => (
            <div key={r} style={{ position: 'absolute', left: s * 0.05, right: s * 0.05, top: s * (0.07 + r * 0.21), height: s * 0.16, borderRadius: s * 0.015, background: '#D3D7DD', display: 'flex', gap: s * 0.012, padding: s * 0.015, boxSizing: 'border-box' }}>
              {Array.from({ length: 7 }).map((_, i) => <div key={i} style={{ flex: 1, borderRadius: 2, background: '#FFFFFF', position: 'relative' }}><div style={{ position: 'absolute', left: '30%', right: '30%', top: (i + r) % 3 ? '20%' : '50%', height: '30%', borderRadius: 2, background: (i + r) % 4 === 0 ? '#F2B33D' : '#5B6470' }} /></div>)}
            </div>
          ))}
        </div>
        {[0.3, 0.5, 0.7].map((x, i) => <div key={i} style={{ position: 'absolute', left: s * x, top: s * 0.86, width: s * 0.025, height: s * 0.14, background: ['#3A86FF', '#F2B33D', '#7A7F87'][i] }} />)}
      </div>
    );
  if (k === 2) // plomberie : tuyaux cuivre sur carrelage
    return (
      <div style={{ ...box, background: '#F3F5F7', backgroundImage: 'linear-gradient(rgba(150,165,180,0.35) 2px, transparent 2px), linear-gradient(90deg, rgba(150,165,180,0.35) 2px, transparent 2px)', backgroundSize: `${s / 5}px ${s / 5}px` }}>
        {[[0.18, 0.08, 0.06, 0.6], [0.18, 0.62, 0.6, 0.06], [0.72, 0.3, 0.06, 0.38], [0.48, 0.3, 0.3, 0.06]].map(([x, y, w, h], i) => (
          <div key={i} style={{ position: 'absolute', left: s * x, top: s * y, width: s * w, height: s * h, borderRadius: s * 0.03, background: 'linear-gradient(135deg, #E0965A, #B5652E)', boxShadow: '0 3px 6px rgba(0,0,0,0.25)' }} />
        ))}
        {[[0.16, 0.6], [0.7, 0.6], [0.7, 0.28]].map(([x, y], i) => <div key={i} style={{ position: 'absolute', left: s * x, top: s * y, width: s * 0.1, height: s * 0.1, borderRadius: '50%', background: '#9C5426' }} />)}
        <div style={{ position: 'absolute', left: s * 0.42, top: s * 0.22, width: s * 0.1, height: s * 0.2, borderRadius: s * 0.02, background: '#C9302C' }} />
      </div>
    );
  // maçonnerie : mur de briques
  return (
    <div style={{ ...box, background: '#CFC6BA' }}>
      {Array.from({ length: 8 }).map((_, r) => (
        <div key={r} style={{ position: 'absolute', left: r % 2 ? -s * 0.12 : 0, top: r * s * 0.125, display: 'flex', gap: s * 0.02 }}>
          {Array.from({ length: 5 }).map((_, i) => <div key={i} style={{ width: s * 0.23, height: s * 0.105, borderRadius: 2, background: ['#B4552F', '#A34A28', '#C0643A', '#9A4426'][(i + r * 2) % 4] }} />)}
        </div>
      ))}
      <div style={{ position: 'absolute', right: s * 0.08, bottom: s * 0.08, width: s * 0.26, height: s * 0.26 }}><ITrowel size={s * 0.26} color="#F4EEE4" stroke={2.2} /></div>
    </div>
  );
};

/** Site fictif « Artisan Exemple » (1280×800) ; galerie 4 carrés à (61 + k·296, 220), côté 270. */
const ArtisanDesktop: React.FC<{ filled: number }> = ({ filled }) => (
  <div style={{ width: 1280, height: 800, background: '#F7F5F1', position: 'relative', overflow: 'hidden', fontFamily: TEXT, color: '#1D232B' }}>
    <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 84, display: 'flex', alignItems: 'center', padding: '0 61px', gap: 14, borderBottom: '1px solid #E5E0D8' }}>
      <div style={{ width: 40, height: 40, borderRadius: 10, background: '#1D232B', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><IWrench size={22} color="#F2B33D" stroke={2.2} /></div>
      <div style={{ fontFamily: TITLE, fontWeight: 800, fontSize: 24 }}>Artisan Exemple</div>
      <div style={{ flex: 1 }} />
      {['Chantiers', 'Savoir-faire', 'Contact'].map((t) => <div key={t} style={{ fontWeight: 600, fontSize: 18, marginLeft: 34 }}>{t}</div>)}
      <div style={{ marginLeft: 30, background: '#F2B33D', color: '#1D232B', fontWeight: 700, fontSize: 17, padding: '12px 22px', borderRadius: 30 }}>Demander un devis</div>
    </div>
    <div style={{ position: 'absolute', left: 61, top: 120, fontFamily: TITLE, fontWeight: 800, fontSize: 52, letterSpacing: -1.5 }}>Nos chantiers</div>
    <div style={{ position: 'absolute', left: 61, top: 186, width: 80, height: 6, borderRadius: 3, background: '#F2B33D' }} />
    {[0, 1, 2, 3].map((k) => (
      <div key={k} style={{ position: 'absolute', left: 61 + k * 296, top: 220, width: 270, height: 270, borderRadius: 18, overflow: 'hidden', border: filled < 1 ? '3px dashed #C9C1B5' : undefined, boxSizing: 'border-box' }}>
        <div style={{ opacity: filled }}><Illus k={k} s={270} /></div>
      </div>
    ))}
    {[0, 1, 2, 3].map((k) => (
      <div key={`c${k}`} style={{ position: 'absolute', left: 61 + k * 296, top: 510 }}>
        <div style={{ width: [150, 170, 140, 160][k], height: 14, borderRadius: 7, background: '#D9D3CA' }} />
        <div style={{ width: 100, height: 10, borderRadius: 5, background: '#E6E1D9', marginTop: 12 }} />
      </div>
    ))}
    <div style={{ position: 'absolute', left: 61, top: 590, display: 'flex', gap: 26 }}>
      {[3, 0, 2, 1].map((k) => <div key={k} style={{ borderRadius: 18, overflow: 'hidden', opacity: 0.9 }}><Illus k={k} s={270} /></div>)}
    </div>
  </div>
);

const ICONS = [IHammer, IBolt, IWrench, IBrick];
const TS = 330, TG = 24, GX = 540 - TS - TG / 2, GY = 540;
const tilePos = (i: number) => [GX + (i % 2) * (TS + TG), GY + Math.floor(i / 2) * (TS + TG)];
const TILES = [0, 1, 2, 3, 2, 0, 3, 1, 0].map((k) => (s: number) => <Illus k={k} s={s} />);

const Scene: React.FC = () => {
  const frame = useCurrentFrame();
  const { wf, cf, f, tl } = useTL();
  const ec = f(tl.endcard);
  const tc = [cf('t1'), cf('t2'), cf('t3'), cf('t4')];
  const LS = 0.86, LX = 540, LY = 900;
  const Wd = 1280 * 0.62 + 36, Hd = 800 * 0.62 + 36;
  const lapPt = (dx: number, dy: number) => [LX + (18 + dx * 0.62 - Wd / 2) * LS, LY + 20 + (18 + dy * 0.62 - (Hd + 40) / 2) * LS];
  const lapIn = lerp(frame, cf('site') - 18, cf('site') + 4, 0, 1);
  const fly = lerp(frame, cf('site') - 8, cf('site') + 26, 0, 1, easeInOut);
  const filled = lerp(frame, cf('site') + 24, cf('site') + 28, 0, 1);
  const pair = lerp(frame, cf('share') - 20, cf('share') + 10, 0, 1, easeInOut);
  const ph = spr(frame, cf('share') - 8, { damping: 17, stiffness: 90 });
  const devOut = lerp(frame, cf('agency') - 14, cf('agency') + 10, 0, 1, easeInOut);
  const shared = lerp(frame, cf('shareOk'), cf('shareOk') + 6, 0, 1);
  return (
    <>
      <Background cam={{ y: -frame * 0.25 }} glow={0.3 * lapIn * (1 - devOut) + 0.35 * lerp(frame, cf('agency'), cf('agency') + 30, 0, 1)} />
      {/* le site */}
      {frame >= cf('site') - 20 && devOut < 1 && (
        <Laptop x={LX - pair * 140} y={LY - pair * 40} scale={LS * (1 - pair * 0.3)} ry={pair * 8} opacity={lapIn * (1 - devOut)} blur={(1 - lapIn) * 10 + devOut * 10} sweepAt={cf('site') + 30}>
          <ArtisanDesktop filled={filled} />
        </Laptop>
      )}
      {/* les réseaux */}
      {frame >= cf('share') - 10 && devOut < 1 && (
        <Phone x={790 + (1 - ph) * 300} y={980} scale={0.6} ry={-8 + Math.sin(frame / 70) * 2} rx={4} opacity={clamp(ph * 2) * (1 - devOut)} blur={devOut * 10}>
          <ProfileScreen name="Artisan Exemple" sub="Artisan · Doubs" initials="AE" avatarBg="#1D232B" avatarFg="#F2B33D" tiles={TILES} reveal={(i) => lerp(frame, cf('share') + i * 3, cf('share') + 14 + i * 3, 0, 1)} />
        </Phone>
      )}
      {/* emplacements des 4 métiers */}
      {frame < cf('flip') + 10 && [0, 1, 2, 3].map((i) => {
        const [gx, gy] = tilePos(i);
        const o = clamp(spr(frame, 6 + i * 4, { damping: 18, stiffness: 90 }) * 1.4) * (1 - lerp(frame, tc[i] - 4, tc[i] + 6, 0, 1));
        return <div key={`slot${i}`} style={{ position: 'absolute', left: gx, top: gy, width: TS, height: TS, borderRadius: 30, border: '2px dashed rgba(8,123,255,0.35)', background: 'rgba(8,123,255,0.04)', boxSizing: 'border-box', opacity: o }} />;
      })}
      {/* les 4 métiers, puis leurs chantiers */}
      {frame < cf('site') + 28 && [0, 1, 2, 3].map((i) => {
        if (frame < tc[i] - 4) return null;
        const p = spr(frame, tc[i] - 4, { damping: 14, stiffness: 130 });
        const hl = inOut(frame, tc[i] - 4, tc[i] + 40, 6, 24);
        const flip = lerp(frame, cf('flip') + i * 7, cf('flip') + 24 + i * 7, 0, 1, easeInOut);
        const [gx, gy] = tilePos(i);
        const [tx, ty] = lapPt(61 + i * 296, 220);
        const e = clamp(fly * 1.1 - i * 0.04);
        const size = TS + (270 * 0.62 * LS - TS) * e;
        const x = gx + (tx - gx) * e, y = gy + (1 - p) * 140 + (ty - gy) * e;
        const I = ICONS[i];
        return (
          <div key={i} style={{ position: 'absolute', left: x, top: y, width: size, height: size, perspective: 1400, opacity: clamp(p * 2) * (1 - lerp(frame, cf('site') + 24, cf('site') + 28, 0, 1)) }}>
            <div style={{ position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transform: `rotateY(${flip * 180}deg) scale(${0.85 + 0.15 * p})` }}>
              {/* face : le métier */}
              <div style={{ position: 'absolute', inset: 0, borderRadius: 30, ...glass(0.35 + hl * 0.6), backfaceVisibility: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: hl > 0.05 ? `0 0 ${50 * hl}px rgba(8,123,255,0.5), 0 20px 50px rgba(0,0,0,0.5)` : '0 20px 50px rgba(0,0,0,0.5)' }}>
                <I size={150} color={hl > 0.4 ? C.white : C.light} stroke={1.6} />
              </div>
              {/* dos : le chantier */}
              <div style={{ position: 'absolute', inset: 0, borderRadius: 30 - 18 * e, overflow: 'hidden', transform: 'rotateY(180deg)', backfaceVisibility: 'hidden', boxShadow: '0 20px 50px rgba(0,0,0,0.5)' }}>
                <Illus k={i} s={size} />
              </div>
            </div>
          </div>
        );
      })}
      <Pill x={610} y={1270} at={cf('share') + 6} out={cf('agency') - 14} icon={IShare} label={shared > 0.5 ? 'Partagé' : 'Partager'} done={shared} size={34} side={1} />
      <DemoTag y={1420} opacity={inOut(frame, cf('site'), cf('agency') - 14, 20, 14)} />
      {/* titres */}
      <Kinetic top={262} size={74} letter={-2.2} out={tc[1] - 6} words={[{ t: 'Menuisiers,', at: wf('s0.0') }]} />
      <Kinetic top={262} size={74} letter={-2.2} out={tc[2] - 6} words={[{ t: 'Électriciens,', at: wf('s0.1') }]} />
      <Kinetic top={262} size={74} letter={-2.2} out={tc[3] - 6} words={[{ t: 'Plombiers,', at: wf('s0.2') }]} />
      <Kinetic top={262} size={74} letter={-2.2} out={wf('s0.4') - 8} words={[{ t: 'Maçons…', at: wf('s0.3') }]} />
      <Kinetic top={262} size={66} letter={-1.8} out={cf('site') - 10} glow words={[{ t: 'Vos chantiers', at: wf('s0.4') }, { t: 'parlent pour vous.', at: wf('s0:parlent') - 4, color: C.blue, br: true }]} />
      <Kinetic top={262} size={66} letter={-1.8} out={cf('share') - 10} words={[{ t: 'Un site', at: wf('s1.0') }, { t: 'pour les montrer,', at: wf('s1:pour') - 4, color: C.blue, br: true }]} />
      <Kinetic top={262} size={66} letter={-1.8} out={cf('agency') - 14} words={[{ t: 'Des réseaux', at: wf('s1:des') - 4 }, { t: 'pour les partager.', at: wf('s1.7') - 4, color: C.blue, br: true }]} />
      {/* signature */}
      <LogoReveal at={cf('agency')} cy={545} width={760} />
      <Kinetic top={760} size={58} letter={-1.4} lineHeight={1.12} out={ec - 12} words={[{ t: 'Aux côtés', at: wf('s2:aux') }, { t: 'des artisans', at: wf('s2:des') }, { t: 'du Doubs.', at: wf('s2:du') - 2, color: C.blue, br: true }]} />
      <EndCard at={ec} logo={false} />
    </>
  );
};

export const W11: React.FC<{ safe?: boolean; cover?: string }> = ({ safe, cover }) => (
  <Shell tl={tlData as unknown as Timeline} safe={safe} cover={cover}><Scene /></Shell>
);
