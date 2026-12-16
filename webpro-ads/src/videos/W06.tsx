import React from 'react';
import { useCurrentFrame } from 'remotion';
import tlData from '../../data/timeline/w06.json';
import { Shell } from '../components/Shell';
import { Background } from '../components/Background';
import { Kinetic } from '../components/Kinetic';
import { Phone, Laptop, DemoTag } from '../components/Devices';
import { MenuiserieDesktop, WoodPanel } from '../components/Mockups';
import { EndCard } from '../components/EndCard';
import { ProfileScreen } from '../components/Kit2';
import { ICheck } from '../components/Icons';
import { useTL, Timeline } from '../lib/timeline';
import { spr, lerp, inOut, easeInOut, clamp, rnd } from '../lib/anim';
import { C, TEXT, TITLE } from '../theme';

// les 3 réalisations (mêmes bois que la galerie du site)
const WORKS: [number, number, number][] = [[26, 44, 90], [32, 58, 0], [20, 34, 45]];
const PICK = [5, 10, 16]; // positions dans la pellicule
const CELL = 96, GAP = 2, GX = 0, GY = 132;
const cellPos = (i: number) => [GX + (i % 4) * (CELL + GAP), GY + Math.floor(i / 4) * (CELL + GAP)];

/** Pellicule photo générique (aucune marque). */
const Roll: React.FC<{ sel: number; dim: number }> = ({ sel, dim }) => (
  <div style={{ width: 390, height: 844, background: '#0B0B0D', color: '#fff', fontFamily: TEXT, position: 'relative', overflow: 'hidden' }}>
    <div style={{ position: 'absolute', left: 20, top: 62, fontWeight: 800, fontSize: 30, fontFamily: TITLE }}>Photos</div>
    <div style={{ position: 'absolute', left: 20, top: 102, fontSize: 15, opacity: 0.55 }}>Récents</div>
    {Array.from({ length: 28 }).map((_, i) => {
      const [x, y] = cellPos(i);
      const w = PICK.indexOf(i);
      const kind = w >= 0 ? 'work' : rnd(i * 3.1) > 0.62 ? 'shot' : rnd(i * 5.3) > 0.5 ? 'wood' : 'misc';
      const c = ['#3A3F48', '#5B4A3C', '#2E3A33', '#6A6F78', '#463A52'][Math.floor(rnd(i * 7.7) * 5)];
      return (
        <div key={i} style={{ position: 'absolute', left: x, top: y, width: CELL, height: CELL, overflow: 'hidden' }}>
          {kind === 'work' && <WoodPanel style={{ width: CELL, height: CELL }} hue={WORKS[w][0]} light={WORKS[w][1]} angle={WORKS[w][2]} />}
          {kind === 'wood' && <WoodPanel style={{ width: CELL, height: CELL, filter: 'saturate(0.5) brightness(0.7)' }} hue={24 + rnd(i) * 10} light={30 + rnd(i * 2) * 20} angle={rnd(i * 4) * 90} />}
          {kind === 'shot' && <div style={{ width: CELL, height: CELL, background: '#D9DCE1', padding: 10, boxSizing: 'border-box' }}>{[60, 80, 45, 70].map((wd, k) => <div key={k} style={{ width: `${wd}%`, height: 7, borderRadius: 4, background: '#AEB4BD', marginBottom: 9 }} />)}</div>}
          {kind === 'misc' && <div style={{ width: CELL, height: CELL, background: `radial-gradient(circle at ${30 + rnd(i) * 40}% ${30 + rnd(i * 9) * 40}%, ${c}, #15171B)` }} />}
          {w >= 0 && sel > 0 && (
            <div style={{ position: 'absolute', right: 6, bottom: 6, width: 26, height: 26, borderRadius: 13, background: C.blue, border: '2px solid #fff', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${clamp(sel * 3 - w)})` }}><ICheck size={16} color="#fff" stroke={3} /></div>
          )}
        </div>
      );
    })}
    <div style={{ position: 'absolute', inset: 0, background: '#000', opacity: dim * 0.55 }} />
  </div>
);

const TILE = (hue: number, light: number, angle: number) => (s: number) => <WoodPanel style={{ width: s, height: s }} hue={hue} light={light} angle={angle} />;
const TXT = (t: string, bg: string, fg: string) => (s: number) => (
  <div style={{ width: s, height: s, background: bg, color: fg, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', fontFamily: TITLE, fontWeight: 800, fontSize: s * 0.15, lineHeight: 1.05, padding: s * 0.1, boxSizing: 'border-box' }}>{t}</div>
);
const POSTS = [TILE(26, 44, 90), TXT('Nouveau chantier', '#231A13', '#E9C9A0'), TILE(32, 58, 0), TILE(20, 34, 45), TILE(30, 50, 30), TXT('Sur mesure', '#F5F0E9', '#231A13'), TILE(34, 62, 45), TXT('Escalier chêne', '#2F4A3A', '#F5F0E9'), TILE(22, 40, 0)];

const Scene: React.FC = () => {
  const frame = useCurrentFrame();
  const { wf, cf, f, tl } = useTL();
  const ec = f(tl.endcard);
  const ph = spr(frame, 4, { damping: 18, stiffness: 80 });
  const dim = inOut(frame, cf('dorment'), cf('lift') + 4, 20, 10);
  const sel = lerp(frame, cf('lift') - 16, cf('lift') + 2, 0, 1);
  const lift = lerp(frame, cf('lift'), cf('lift') + 28, 0, 1, easeInOut);
  const phAway = lerp(frame, cf('lift') + 4, cf('site') + 6, 0, 1, easeInOut);
  const lp = spr(frame, cf('site') - 4, { damping: 18, stiffness: 85 });
  const toSite = lerp(frame, cf('land') - 26, cf('land'), 0, 1, easeInOut);
  const lapAway = lerp(frame, cf('posts') - 4, cf('posts') + 26, 0, 1, easeInOut);
  const p2 = spr(frame, cf('posts'), { damping: 18, stiffness: 85 });
  const p2Out = lerp(frame, ec - 16, ec + 10, 0, 1, easeInOut);
  const grid = (i: number) => lerp(frame, cf('grid') - 6 + i * 3, cf('grid') + 10 + i * 3, 0, 1);
  // repères écran → image
  const PS = 0.94, PX = 540, PY = 905;
  const phonePt = (sx: number, sy: number) => [PX - 215 * PS + 20 * PS + sx * PS, PY - 442 * PS + 20 * PS + sy * PS];
  const LS = 0.92, LX = 540, LY = 880 + (1 - lp) * 600;
  const Wd = 1280 * 0.62 + 36, Hd = 800 * 0.62 + 36;
  const lapPt = (dx: number, dy: number) => [LX + (18 + dx * 0.62 - Wd / 2) * LS, LY + 20 + (18 + dy * 0.62 - (Hd + 40) / 2) * LS];
  const SCROLL = 520;
  return (
    <>
      <Background cam={{ y: -frame * 0.25, s: 1 + lift * 0.03 }} dim={dim * 0.4} glow={lerp(frame, cf('land'), cf('land') + 20, 0, 0.6) * (1 - lapAway) + p2 * 0.3 * (1 - lerp(frame, ec, ec + 30, 0, 1))} />
      {/* 1. la pellicule du téléphone */}
      {phAway < 1 && (
        <Phone x={PX} y={(1 - ph) * 1000 + PY + phAway * 80} scale={PS * (1 - phAway * 0.25)} ry={-6 + ph * 4} rx={4} opacity={clamp(ph * 2) * (1 - phAway)} blur={phAway * 12}>
          <Roll sel={sel} dim={dim} />
        </Phone>
      )}
      {/* 2. le site : galerie */}
      {frame >= cf('site') - 6 && lapAway < 1 && (
        <Laptop x={LX - lapAway * 160} y={LY - lapAway * 80} scale={LS * (1 - lapAway * 0.3)} ry={lapAway * 14} rx={4} opacity={clamp(lp * 2) * (1 - lapAway)} blur={lapAway * 10} sweepAt={cf('land') + 2}>
          <MenuiserieDesktop scroll={SCROLL} />
        </Laptop>
      )}
      {/* emplacements vides de la galerie, comblés à l'atterrissage */}
      {frame >= cf('site') - 6 && frame < cf('land') + 8 && WORKS.map((_, i) => {
        const [cx, cy] = lapPt(56 + i * 397 + 186, 78 + 560 + 30 - SCROLL + 60 + 110);
        const w = 373 * 0.62 * LS, h = 220 * 0.62 * LS;
        return <div key={i} style={{ position: 'absolute', left: cx - w / 2 - 2, top: cy - h / 2 - 2, width: w + 4, height: h + 4, borderRadius: 8, background: '#F5F0E9', border: `2px dashed ${C.blue}`, boxSizing: 'border-box', opacity: clamp(lp * 2) * (1 - lerp(frame, cf('land') - 2, cf('land') + 8, 0, 1)) }} />;
      })}
      {/* les 3 réalisations s'envolent : pellicule → devant → galerie du site */}
      {frame >= cf('lift') && toSite < 1 && WORKS.map((w, i) => {
        const [sx, sy] = cellPos(PICK[i]);
        const a = phonePt(sx + CELL / 2, sy + CELL / 2);
        const b = [300 + i * 240, 930];
        const card = lapPt(56 + i * 397 + 186, 78 + 560 + 30 - SCROLL + 60 + 110);
        const e = lift, g = toSite;
        const x = a[0] + (b[0] - a[0]) * e + (card[0] - b[0]) * g;
        const y = a[1] + (b[1] - a[1]) * e - Math.sin(e * Math.PI) * 60 + (card[1] - b[1]) * g;
        const wdt = CELL * PS + (220 - CELL * PS) * e + (373 * 0.62 * LS - 220) * g;
        const hgt = CELL * PS + (220 - CELL * PS) * e + (220 * 0.62 * LS - 220) * g;
        return (
          <div key={i} style={{ position: 'absolute', left: x - wdt / 2, top: y - hgt / 2, width: wdt, height: hgt, borderRadius: 8 + 16 * e - 12 * g, overflow: 'hidden',
            boxShadow: `0 ${30 * e}px ${60 * e}px rgba(0,0,0,0.55), 0 0 ${40 * e * (1 - g)}px rgba(8,123,255,0.45)`, outline: `${3 * e * (1 - g)}px solid ${C.light}`, transform: `rotate(${(i - 1) * 4 * e * (1 - g)}deg)`, opacity: 1 - lerp(frame, cf('land') - 4, cf('land'), 0, 1) }}>
            <WoodPanel style={{ width: '100%', height: '100%' }} hue={w[0]} light={w[1]} angle={w[2]} />
          </div>
        );
      })}
      {/* 3. les réseaux : publications soignées */}
      {frame >= cf('posts') - 4 && frame < ec + 12 && (
        <Phone x={540 + (1 - p2) * 420} y={905} scale={PS * (1 - p2Out * 0.2)} ry={-10 + p2 * 6 + Math.sin(frame / 80) * 2} rx={5} rz={(1 - p2) * 8} opacity={clamp(p2 * 2) * (1 - p2Out)} blur={p2Out * 12}>
          <ProfileScreen name="Menuiserie Exemple" sub="Menuisier · Doubs" initials="ME" avatarBg="#231A13" avatarFg="#E9C9A0" tiles={POSTS} reveal={grid} />
        </Phone>
      )}
      <DemoTag y={1404} opacity={inOut(frame, cf('site'), ec - 20, 20, 16)} />
      <Kinetic top={262} size={68} letter={-2} out={wf('s1.0') - 6} words={[{ t: 'Vos réalisations', at: wf('s0:realisations') }, { t: 'dorment ?', at: wf('s0:dorment'), color: 'rgba(247,249,252,0.55)', br: true }]} />
      <Kinetic top={262} size={70} letter={-2} out={cf('site') - 6} glow words={[{ t: 'Mettez-les', at: wf('s1.0') }, { t: 'en valeur.', at: wf('s1:en'), color: C.blue, br: true }]} />
      <Kinetic top={262} size={68} letter={-2} out={cf('posts') - 6} words={[{ t: 'Une galerie', at: wf('s2:galerie') - 6 }, { t: 'sur votre site,', at: wf('s2:sur'), color: C.blue, br: true }]} />
      <Kinetic top={262} size={68} letter={-2} out={ec - 14} glow words={[{ t: 'Des publications', at: wf('s2:publications') }, { t: 'soignées.', at: wf('s2:soignees'), color: C.blue, br: true }]} />
      <EndCard at={ec} />
    </>
  );
};

export const W06: React.FC<{ safe?: boolean; cover?: string }> = ({ safe, cover }) => (
  <Shell tl={tlData as unknown as Timeline} safe={safe} cover={cover}><Scene /></Shell>
);
