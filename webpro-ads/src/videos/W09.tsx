import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import tlData from '../../data/timeline/w09.json';
import { Shell } from '../components/Shell';
import { Background } from '../components/Background';
import { Kinetic } from '../components/Kinetic';
import { Phone, Laptop, DemoTag } from '../components/Devices';
import { EndCard } from '../components/EndCard';
import { TraceLine } from '../components/TraceLine';
import { glass, Pill, ProfileScreen } from '../components/Kit2';
import { ISparkle } from '../components/Icons';
import { useTL, Timeline } from '../lib/timeline';
import { spr, lerp, inOut, easeInOut, clamp, rnd } from '../lib/anim';
import { C, TEXT, TITLE } from '../theme';

// charte fictive « Atelier Exemple »
const P = { green: '#1F3A34', sage: '#8FAE96', terra: '#E8B4A0', cream: '#F4EEE4' };
const SW = [{ c: P.green, n: 'Vert profond' }, { c: P.sage, n: 'Sauge' }, { c: P.terra, n: 'Terracotta' }, { c: P.cream, n: 'Crème' }];

/** Petites compositions graphiques dans la charte (arche, soleil, vase). */
const Arch: React.FC<{ w: number; h: number; c: string; style?: React.CSSProperties }> = ({ w, h, c, style }) => (
  <div style={{ position: 'absolute', width: w, height: h, background: c, borderRadius: `${w / 2}px ${w / 2}px 0 0`, ...style }} />
);
const Vase: React.FC<{ s: number; c: string; x: number; y: number }> = ({ s, c, x, y }) => (
  <div style={{ position: 'absolute', left: x, top: y }}>
    <div style={{ position: 'absolute', left: s * 0.32, top: 0, width: s * 0.36, height: s * 0.16, background: c, borderRadius: s * 0.04 }} />
    <div style={{ position: 'absolute', left: 0, top: s * 0.12, width: s, height: s * 0.9, background: c, borderRadius: '46% 46% 30% 30%' }} />
  </div>
);
const tile = (k: number) => (s: number) => {
  const T: React.CSSProperties = { width: s, height: s, position: 'relative', overflow: 'hidden' };
  const txt = (t: string, fg: string) => <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', fontFamily: TITLE, fontWeight: 800, fontSize: s * 0.15, lineHeight: 1.05, color: fg, padding: s * 0.1, boxSizing: 'border-box' }}>{t}</div>;
  switch (k % 6) {
    case 0: return <div style={{ ...T, background: P.cream }}><Arch w={s * 0.56} h={s * 0.7} c={P.green} style={{ left: s * 0.22, bottom: 0 }} /><div style={{ position: 'absolute', left: s * 0.58, top: s * 0.14, width: s * 0.24, height: s * 0.24, borderRadius: '50%', background: P.terra }} /></div>;
    case 1: return <div style={{ ...T, background: P.green }}>{txt('Fait main', P.cream)}<div style={{ position: 'absolute', left: s * 0.42, bottom: s * 0.16, width: s * 0.16, height: 4, borderRadius: 2, background: P.terra }} /></div>;
    case 2: return <div style={{ ...T, background: P.terra }}><div style={{ position: 'absolute', left: s * 0.2, top: s * 0.2, width: s * 0.6, height: s * 0.6, borderRadius: '50%', background: P.cream }} /><Vase s={s * 0.28} c={P.green} x={s * 0.36} y={s * 0.34} /></div>;
    case 3: return <div style={{ ...T, background: P.sage }}>{txt('Nouveautés', P.green)}</div>;
    case 4: return <div style={{ ...T, background: P.cream }}><Vase s={s * 0.4} c={P.sage} x={s * 0.14} y={s * 0.36} /><Vase s={s * 0.3} c={P.green} x={s * 0.56} y={s * 0.46} /></div>;
    default: return <div style={{ ...T, background: P.green }}><Arch w={s * 0.5} h={s * 0.62} c={P.terra} style={{ left: s * 0.25, bottom: 0 }} /><div style={{ position: 'absolute', left: s * 0.4, top: s * 0.5, width: s * 0.2, height: s * 0.2, borderRadius: '50%', background: P.cream }} /></div>;
  }
};
const TILES = [0, 1, 2, 3, 4, 5, 2, 0, 1].map(tile);

/** Avant : publications sans charte (couleurs et polices dépareillées). */
const CH = [
  { bg: '#FF3D7F', fg: '#FFF200', t: 'Nouveau !', ff: 'serif', rot: -14 },
  { bg: '#3A86FF', fg: '#FF6B00', t: 'INFO', ff: 'monospace', rot: 9 },
  { bg: '#FFD400', fg: '#7B2FF7', t: 'Bientôt…', ff: 'cursive', rot: -6 },
  { bg: '#00C2A8', fg: '#1B1B1B', t: 'Atelier', ff: 'serif', rot: 16 },
  { bg: '#7B2FF7', fg: '#00FFB2', t: 'À VOIR', ff: 'monospace', rot: -11 },
  { bg: '#FF6B00', fg: '#FFFFFF', t: 'Coucou', ff: 'cursive', rot: 7 },
];
const Chaos: React.FC<{ i: number; s: number }> = ({ i, s }) => {
  const c = CH[i];
  return (
    <div style={{ width: s, height: s, background: c.bg, position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: s * (0.1 + rnd(i) * 0.3), top: s * (0.1 + rnd(i * 3) * 0.3), width: s * 0.4, height: s * 0.4, borderRadius: i % 2 ? '50%' : 8, background: c.fg, opacity: 0.55, transform: `rotate(${rnd(i * 7) * 90}deg)` }} />
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'flex-end', justifyContent: i % 2 ? 'flex-start' : 'flex-end', padding: s * 0.08, fontFamily: c.ff, fontWeight: 700, fontSize: s * (0.13 + rnd(i * 5) * 0.06), color: c.fg, fontStyle: i % 3 === 0 ? 'italic' : 'normal' }}>{c.t}</div>
    </div>
  );
};

/** Site vitrine fictif dans la même charte (1280×800). */
const AtelierDesktop: React.FC = () => (
  <div style={{ width: 1280, height: 800, background: P.cream, position: 'relative', overflow: 'hidden', fontFamily: TEXT, color: P.green }}>
    <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 84, display: 'flex', alignItems: 'center', padding: '0 60px', gap: 16, borderBottom: '1px solid rgba(31,58,52,0.12)' }}>
      <div style={{ width: 44, height: 44, borderRadius: 22, background: P.green, color: P.cream, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: TITLE, fontWeight: 800, fontSize: 17 }}>AE</div>
      <div style={{ fontFamily: TITLE, fontWeight: 800, fontSize: 24 }}>Atelier Exemple</div>
      <div style={{ flex: 1 }} />
      {['Créations', "L'atelier", 'Contact'].map((t) => <div key={t} style={{ fontWeight: 600, fontSize: 18, marginLeft: 34 }}>{t}</div>)}
    </div>
    <div style={{ position: 'absolute', left: 60, top: 160, width: 560 }}>
      <div style={{ width: 70, height: 6, borderRadius: 3, background: P.terra, marginBottom: 26 }} />
      <div style={{ fontFamily: TITLE, fontWeight: 800, fontSize: 68, lineHeight: 1.02, letterSpacing: -2 }}>Créations<br />faites main</div>
      {[92, 80, 60].map((w, k) => <div key={k} style={{ width: `${w}%`, height: 14, borderRadius: 7, background: 'rgba(31,58,52,0.14)', marginTop: k ? 14 : 34 }} />)}
      <div style={{ display: 'inline-block', marginTop: 40, background: P.green, color: P.cream, padding: '18px 34px', borderRadius: 40, fontWeight: 700, fontSize: 20 }}>Découvrir</div>
    </div>
    <div style={{ position: 'absolute', left: 700, top: 130, width: 520, height: 470, borderRadius: 26, background: P.sage, overflow: 'hidden' }}>
      <Arch w={260} h={360} c={P.green} style={{ left: 60, bottom: 0 }} />
      <div style={{ position: 'absolute', left: 330, top: 60, width: 120, height: 120, borderRadius: '50%', background: P.terra }} />
      <Vase s={130} c={P.cream} x={330} y={300} />
    </div>
    <div style={{ position: 'absolute', left: 60, top: 640, display: 'flex', gap: 24 }}>
      {[0, 2, 4, 5, 3].map((k) => <div key={k} style={{ borderRadius: 16, overflow: 'hidden' }}>{tile(k)(224)}</div>)}
    </div>
  </div>
);

const TS = 230, TG = 14, GX = 540 - (3 * TS + 2 * TG) / 2, GY = 610;
const gridPos = (i: number) => [GX + (i % 3) * (TS + TG), GY + Math.floor(i / 3) * (TS + TG)];
const chaosPos = [[160, 590, 250], [610, 560, 220], [420, 860, 240], [180, 1110, 210], [660, 940, 230], [460, 1220, 200]];

const Scene: React.FC = () => {
  const frame = useCurrentFrame();
  const { wf, cf, f, tl } = useTL();
  const ec = f(tl.endcard);
  const boardOut = lerp(frame, cf('chaos') - 10, cf('chaos') + 12, 0, 1, easeInOut);
  const order = lerp(frame, cf('order') - 6, cf('order') + 22, 0, 1, easeInOut);
  const gridOut = lerp(frame, cf('devices') - 12, cf('devices') + 14, 0, 1, easeInOut);
  const lap = spr(frame, cf('devices') - 4, { damping: 18, stiffness: 85 });
  const ph = spr(frame, cf('devices') + 8, { damping: 17, stiffness: 90 });
  const out = lerp(frame, ec - 16, ec + 8, 0, 1, easeInOut);
  const typeIn = spr(frame, cf('type'), { damping: 16, stiffness: 120 });
  const markIn = spr(frame, cf('type') + 8, { damping: 14, stiffness: 140 });
  const wordIn = spr(frame, cf('type') + 18, { damping: 16, stiffness: 120 });
  return (
    <>
      <Background cam={{ y: -frame * 0.25 }} glow={0.4 * order * (1 - gridOut) + 0.4 * lap * (1 - lerp(frame, ec, ec + 30, 0, 1))} />
      {/* 1. la charte : couleurs puis style */}
      {boardOut < 1 && (
        <AbsoluteFill style={{ opacity: 1 - boardOut, transform: `scale(${1 - boardOut * 0.1})`, filter: boardOut > 0.01 ? `blur(${boardOut * 10}px)` : undefined }}>
          {SW.map((s, i) => {
            const p = spr(frame, cf('swatch') + i * 6, { damping: 13, stiffness: 150 });
            return (
              <div key={i} style={{ position: 'absolute', left: 190 + i * 180, top: 520 + (1 - p) * 120, width: 160, height: 236, borderRadius: 20, overflow: 'hidden', background: '#11161D', border: '1.5px solid rgba(247,249,252,0.12)', opacity: clamp(p * 2), transform: `rotate(${(1 - p) * (i - 1.5) * 8}deg)`, boxShadow: '0 20px 40px rgba(0,0,0,0.45)' }}>
                <div style={{ height: 160, background: s.c }} />
                <div style={{ padding: '14px 14px 0', fontFamily: TEXT, fontWeight: 700, fontSize: 19, color: C.white }}>{s.n}</div>
                <div style={{ padding: '4px 14px', fontFamily: TEXT, fontWeight: 500, fontSize: 17, color: C.grey, letterSpacing: 1 }}>{s.c}</div>
              </div>
            );
          })}
          {frame >= cf('type') - 2 && (
            <>
              <div style={{ position: 'absolute', left: 190, top: 800 + (1 - typeIn) * 80, width: 340, height: 270, borderRadius: 26, ...glass(0.4), opacity: clamp(typeIn * 2), overflow: 'hidden' }}>
                <div style={{ position: 'absolute', left: 30, top: 18, fontFamily: TITLE, fontWeight: 800, fontSize: 150, color: P.cream, letterSpacing: -4 }}>Aa</div>
                <div style={{ position: 'absolute', left: 32, bottom: 28, fontFamily: TEXT, fontWeight: 600, fontSize: 22, color: C.grey }}>Typographie</div>
                <div style={{ position: 'absolute', right: 28, bottom: 34, width: 60, height: 6, borderRadius: 3, background: P.terra }} />
              </div>
              <div style={{ position: 'absolute', left: 550, top: 800 + (1 - markIn) * 80, width: 340, height: 270, borderRadius: 26, background: P.cream, opacity: clamp(markIn * 2), overflow: 'hidden', boxShadow: '0 20px 40px rgba(0,0,0,0.45)' }}>
                <Arch w={110} h={140} c={P.sage} style={{ left: 115, top: 40 }} />
                <div style={{ position: 'absolute', left: 120, top: 70, width: 100, height: 100, borderRadius: 50, background: P.green, color: P.cream, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: TITLE, fontWeight: 800, fontSize: 38, transform: `scale(${0.7 + 0.3 * markIn})` }}>AE</div>
                <div style={{ position: 'absolute', left: 0, right: 0, bottom: 28, textAlign: 'center', fontFamily: TEXT, fontWeight: 600, fontSize: 22, color: P.green }}>Logo</div>
              </div>
              <div style={{ position: 'absolute', left: 190, top: 1094 + (1 - wordIn) * 60, width: 700, height: 120, borderRadius: 26, background: P.green, opacity: clamp(wordIn * 2), display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 18, boxShadow: '0 20px 40px rgba(0,0,0,0.45)' }}>
                <div style={{ width: 18, height: 18, borderRadius: 9, background: P.terra }} />
                <div style={{ fontFamily: TITLE, fontWeight: 800, fontSize: 46, color: P.cream, letterSpacing: -1 }}>Atelier Exemple</div>
              </div>
            </>
          )}
        </AbsoluteFill>
      )}
      {/* 2. publications : désordre → cohérence */}
      {frame >= cf('chaos') - 4 && gridOut < 1 && (
        <AbsoluteFill style={{ opacity: 1 - gridOut, transform: `translate(${gridOut * 250}px, ${gridOut * 120}px) scale(${1 - gridOut * 0.5})`, transformOrigin: '540px 800px' }}>
          <div style={{ position: 'absolute', left: GX - 26, top: GY - 26, width: 3 * TS + 2 * TG + 52, height: 2 * TS + TG + 52, borderRadius: 34, ...glass(0.5), opacity: order }} />
          {CH.map((c, i) => {
            const pin = spr(frame, cf('chaos') + i * 5, { damping: 12, stiffness: 150 });
            const [cx, cy, cs] = chaosPos[i];
            const [gx, gy] = gridPos(i);
            const e = clamp(order * 1.15 - i * 0.03);
            const x = cx + (gx - cx) * e, y = cy + (gy - cy) * e, s = cs + (TS - cs) * e;
            const rot = c.rot * (1 - e);
            return (
              <div key={i} style={{ position: 'absolute', left: x, top: y + (1 - pin) * 200, width: s, height: s, borderRadius: 18 - 4 * e, overflow: 'hidden', opacity: clamp(pin * 2), transform: `rotate(${rot}deg) scale(${0.6 + 0.4 * pin})`, boxShadow: '0 20px 40px rgba(0,0,0,0.5)' }}>
                <div style={{ position: 'absolute', inset: 0, transform: `scale(${s / cs})`, transformOrigin: '0 0' }}><Chaos i={i} s={cs} /></div>
                <div style={{ position: 'absolute', inset: 0, opacity: clamp(e * 1.6 - 0.3) }}>{tile(i)(s)}</div>
              </div>
            );
          })}
        </AbsoluteFill>
      )}
      {/* 3. du site aux réseaux */}
      {frame >= cf('devices') - 6 && frame < ec + 10 && (
        <>
          <Laptop x={440} y={(1 - lap) * 800 + 920} scale={0.62 * (1 - out * 0.1)} ry={8 - lap * 4} rx={4} opacity={clamp(lap * 2) * (1 - out)} blur={out * 10} sweepAt={cf('devices') + 26}>
            <AtelierDesktop />
          </Laptop>
          <Phone x={792 + (1 - ph) * 300} y={1010} scale={0.52 * (1 - out * 0.1)} ry={-10 + ph * 4} rx={4} opacity={clamp(ph * 2) * (1 - out)} blur={out * 10} sweepAt={cf('reseaux') + 4}>
            <ProfileScreen name="Atelier Exemple" sub="Créations · Doubs" initials="AE" avatarBg={P.green} avatarFg={P.cream} tiles={TILES} />
          </Phone>
          <TraceLine d="M 450 730 C 540 640, 700 650, 790 765" start={cf('reseaux') - 4} dur={30} width={5} fadeOut={ec - 24} />
        </>
      )}
      <Pill cx={540} y={1296} at={cf('pro')} out={ec - 14} icon={ISparkle} label="Image professionnelle" done={lerp(frame, cf('pro') + 20, cf('pro') + 26, 0, 1)} size={36} />
      <DemoTag y={1440} opacity={inOut(frame, cf('devices'), ec - 16, 20, 14)} />
      <Kinetic top={262} size={80} letter={-2.4} out={wf('s1.0') - 6} words={[{ t: 'Vos', at: wf('s0.0') }, { t: 'couleurs.', at: wf('s0:couleurs'), color: C.blue }]} />
      <Kinetic top={262} size={80} letter={-2.4} out={cf('chaos') - 10} words={[{ t: 'Votre', at: wf('s1.0') }, { t: 'style.', at: wf('s1:style'), color: C.blue }]} />
      <Kinetic top={262} size={60} letter={-1.6} out={cf('devices') - 10} glow words={[{ t: 'Vos publications', at: wf('s2.0') }, { t: 'se reconnaissent', at: wf('s2:reconnaissent') - 8, color: C.blue, br: true }, { t: "au premier coup d'œil.", at: wf('s2:premier') - 4, br: true }]} />
      <Kinetic top={262} size={60} letter={-1.6} out={ec - 14} words={[{ t: 'Des visuels', at: wf('s3.0') }, { t: 'cohérents,', at: wf('s3:coherents') - 4, color: C.blue }, { t: 'du site', at: wf('s3:du') - 2, br: true }, { t: 'aux réseaux.', at: wf('s3:aux') - 2, color: C.blue }]} />
      <EndCard at={ec} />
    </>
  );
};

export const W09: React.FC<{ safe?: boolean; cover?: string }> = ({ safe, cover }) => (
  <Shell tl={tlData as unknown as Timeline} safe={safe} cover={cover}><Scene /></Shell>
);
