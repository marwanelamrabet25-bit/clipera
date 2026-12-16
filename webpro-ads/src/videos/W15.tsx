import React from 'react';
import { useCurrentFrame } from 'remotion';
import tlData from '../../data/timeline/w15.json';
import { Shell } from '../components/Shell';
import { Background } from '../components/Background';
import { Kinetic } from '../components/Kinetic';
import { EndCard } from '../components/EndCard';
import { TraceLine } from '../components/TraceLine';
import { glass, Pill } from '../components/Kit2';
import { ILaptop, IUsers, IPalette, IFilm, IMsg, IPin } from '../components/Icons';
import { useTL, Timeline } from '../lib/timeline';
import { spr, lerp, inOut, easeInOut, clamp } from '../lib/anim';
import { C } from '../theme';

const ICONS = [ILaptop, IUsers, IPalette, IFilm];
// grille 2×2 (début) puis rangée de 4 reliée au centre
const GS = 330, GG = 24;
const gridC = (i: number) => [540 + ((i % 2) - 0.5) * (GS + GG), 645 + Math.floor(i / 2) * (GS + GG)];
const RS = 170;
const rowC = (i: number) => [255 + i * 190, 610];
const NODE: [number, number] = [540, 990];

const Scene: React.FC = () => {
  const frame = useCurrentFrame();
  const { wf, cf, f, tl } = useTL();
  const ec = f(tl.endcard);
  const tc = [cf('tile1'), cf('tile2'), cf('tile3'), cf('tile4')];
  const toRow = lerp(frame, cf('link') - 12, cf('link') + 16, 0, 1, easeInOut);
  const node = spr(frame, cf('link') + 10, { damping: 14, stiffness: 120 });
  const gather = lerp(frame, cf('gather') - 4, cf('gather') + 18, 0, 1, easeInOut);
  const nodeOut = lerp(frame, ec - 4, ec + 14, 0, 1, easeInOut);
  const pin = spr(frame, cf('pin'), { damping: 11, stiffness: 170 });
  const pulse = ((frame - cf('pin')) % 50) / 50;
  const slogan = [3, 4, 5, 6, 7, 8].map((k) => wf(`s5.${k}`));
  return (
    <>
      <Background cam={{ y: -frame * 0.25 }} glow={0.25 * spr(frame, tc[0]) + 0.35 * node * (1 - nodeOut) + 0.2 * lerp(frame, ec, ec + 40, 0, 1)} />
      {/* liens vers l'interlocuteur unique */}
      {frame >= cf('link') && frame < cf('gather') + 6 && [0, 1, 2, 3].map((i) => {
        const [x, y] = rowC(i);
        const d = `M ${x} ${y + RS / 2 + 6} C ${x} ${y + 200}, ${NODE[0] + (x - NODE[0]) * 0.3} ${NODE[1] - 200}, ${NODE[0]} ${NODE[1] - 96}`;
        return <TraceLine key={i} d={d} start={cf('link') + 8 + i * 5} dur={26} width={4} fadeOut={cf('gather') - 10} />;
      })}
      {/* emplacements des 4 services */}
      {frame < cf('link') && [0, 1, 2, 3].map((i) => {
        const [gx, gy] = gridC(i);
        const o = clamp(spr(frame, 4 + i * 4, { damping: 18, stiffness: 90 }) * 1.4) * (1 - lerp(frame, tc[i] - 4, tc[i] + 6, 0, 1));
        return <div key={`slot${i}`} style={{ position: 'absolute', left: gx - GS / 2, top: gy - GS / 2, width: GS, height: GS, borderRadius: GS * 0.16, border: '2px dashed rgba(8,123,255,0.35)', background: 'rgba(8,123,255,0.04)', boxSizing: 'border-box', opacity: o }} />;
      })}
      {/* les 4 services */}
      {frame < ec + 4 && [0, 1, 2, 3].map((i) => {
        if (frame < tc[i] - 4) return null;
        const p = spr(frame, tc[i] - 4, { damping: 13, stiffness: 140 });
        const hl = inOut(frame, tc[i] - 4, tc[i] + 50, 6, 26) * (1 - toRow) + inOut(frame, cf('link') + 18 + i * 5, cf('link') + 40 + i * 5, 6, 16);
        const [gx, gy] = gridC(i), [rx, ry] = rowC(i);
        const e = toRow;
        let cx = gx + (rx - gx) * e, cy = gy + (ry - gy) * e, s = GS + (RS - GS) * e;
        cx += (NODE[0] - cx) * gather; cy += (NODE[1] - cy) * gather; s *= 1 - gather * 0.8;
        const I = ICONS[i];
        return (
          <div key={i} style={{ position: 'absolute', left: cx - s / 2, top: cy - s / 2 + (1 - p) * 120, width: s, height: s, borderRadius: s * 0.16, ...glass(0.35 + hl * 0.6), opacity: clamp(p * 2) * (1 - clamp(gather * 1.4 - 0.3)), transform: `scale(${0.85 + 0.15 * p})`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: `0 24px 50px rgba(0,0,0,0.5), 0 0 ${60 * hl}px rgba(8,123,255,0.5)` }}>
            <I size={s * 0.44} color={hl > 0.4 ? C.white : C.light} stroke={1.5} />
          </div>
        );
      })}
      {/* l'interlocuteur unique, ici */}
      {frame >= cf('link') + 6 && nodeOut < 1 && (
        <div style={{ position: 'absolute', left: NODE[0], top: NODE[1], opacity: clamp(node * 2) * (1 - nodeOut), transform: `scale(${(0.6 + 0.4 * node) * (1 + gather * 0.15)})` }}>
          <div style={{ position: 'absolute', left: -130, top: -130, width: 260, height: 260, borderRadius: '50%', background: 'radial-gradient(circle, rgba(8,123,255,0.35), rgba(8,123,255,0) 70%)' }} />
          {frame >= cf('pin') && <div style={{ position: 'absolute', left: -96, top: -96, width: 192, height: 192, borderRadius: '50%', border: `3px solid ${C.light}`, transform: `scale(${1 + pulse * 0.8})`, opacity: (1 - pulse) * 0.7 }} />}
          <div style={{ position: 'absolute', left: -96, top: -96, width: 192, height: 192, borderRadius: '50%', background: `linear-gradient(135deg, ${C.blue}, ${C.light})`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 60px rgba(8,123,255,0.6), inset 0 2px 0 rgba(255,255,255,0.35)' }}>
            <div style={{ position: 'absolute', opacity: 1 - clamp(pin * 2) }}><IMsg size={88} color="#fff" stroke={2} /></div>
            <div style={{ position: 'absolute', opacity: clamp(pin * 2), transform: `translateY(${(1 - pin) * -40}px) scale(${0.6 + 0.4 * pin})` }}><IPin size={92} color="#fff" stroke={2} /></div>
          </div>
        </div>
      )}
      <Pill cx={540} y={1132} at={cf('pin') + 6} out={cf('gather') - 6} icon={IPin} label="Doubs (25)" size={36} />
      {/* titres */}
      <Kinetic top={262} size={76} letter={-2.4} out={tc[1] - 8} words={[{ t: 'Un site', at: wf('s0.0') }, { t: 'internet.', at: wf('s0:internet') - 4, color: C.blue }]} />
      <Kinetic top={262} size={76} letter={-2.4} out={tc[2] - 8} words={[{ t: 'Des réseaux', at: wf('s1.0') }, { t: 'sociaux.', at: wf('s1:sociaux') - 4, color: C.blue, br: true }]} />
      <Kinetic top={262} size={76} letter={-2.4} out={tc[3] - 8} words={[{ t: 'Des', at: wf('s2.0') }, { t: 'visuels.', at: wf('s2:visuels') - 2, color: C.blue }]} />
      <Kinetic top={262} size={76} letter={-2.4} out={wf('s4.0') - 8} words={[{ t: 'Des', at: wf('s3.0') }, { t: 'Reels.', at: wf('s3:reels') - 2, color: C.blue }]} />
      <Kinetic top={262} size={68} letter={-2} out={wf('s4:ici') - 8} glow words={[{ t: 'Un seul', at: wf('s4.0') }, { t: 'interlocuteur,', at: wf('s4:interlocuteur') - 4, color: C.blue, br: true }]} />
      <Kinetic top={262} size={68} letter={-2} out={ec - 12} words={[{ t: 'ici,', at: wf('s4:ici') - 2 }, { t: 'dans le Doubs.', at: wf('s4:dans') - 2, color: C.blue, br: true }]} />
      <EndCard at={ec} slogan={slogan} />
    </>
  );
};

export const W15: React.FC<{ safe?: boolean; cover?: string }> = ({ safe, cover }) => (
  <Shell tl={tlData as unknown as Timeline} safe={safe} cover={cover}><Scene /></Shell>
);
