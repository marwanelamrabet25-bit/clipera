import React from 'react';
import { useCurrentFrame } from 'remotion';
import tlData from '../../data/timeline/w14.json';
import { Shell } from '../components/Shell';
import { Background } from '../components/Background';
import { Kinetic } from '../components/Kinetic';
import { EndCard } from '../components/EndCard';
import { glass, Pill, Mention } from '../components/Kit2';
import { DOUBS, TOWNS, proj, pathOf, TownDot, View } from '../components/DoubsMap';
import { IUsers, ICal, IShop, IHand, IPin, IImage, IPlay, IText, ICheck } from '../components/Icons';
import { useTL, Timeline } from '../lib/timeline';
import { spr, lerp, inOut, easeInOut, clamp } from '../lib/anim';
import { C, TEXT, TITLE } from '../theme';

const V: View = { lon: 6.4, lat: 47.075, k: 600, cx: 540, cy: 870 };

const Card: React.FC<{ y: number; p: number; out: number; I: React.FC<any>; t: string; dy?: number; ds?: number }> = ({ y, p, out, I, t, dy = 0, ds = 0 }) => (
  <div style={{ position: 'absolute', left: 160, top: y + (1 - p) * 100 + dy, width: 760, height: 140, borderRadius: 30, ...glass(0.55), display: 'flex', alignItems: 'center', gap: 26, padding: '0 34px', boxSizing: 'border-box', opacity: clamp(p * 2) * (1 - out), transform: `scale(${(0.9 + 0.1 * p) * (1 - ds)})`, filter: out > 0.01 ? `blur(${out * 6}px)` : undefined }}>
    <div style={{ width: 84, height: 84, borderRadius: 42, background: `linear-gradient(135deg, ${C.blue}, ${C.light})`, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: '0 0 84px' }}><I size={42} color="#fff" stroke={2} /></div>
    <div style={{ fontFamily: TITLE, fontWeight: 800, fontSize: 36, color: C.white, letterSpacing: -0.6, lineHeight: 1.1, whiteSpace: 'nowrap' }}>{t}</div>
  </div>
);

const Scene: React.FC = () => {
  const frame = useCurrentFrame();
  const { wf, cf, f, tl } = useTL();
  const ec = f(tl.endcard);
  const draw = lerp(frame, cf('map') - 6, cf('map') + 40, 0, 1, easeInOut);
  const mapOut = lerp(frame, wf('s1.0') - 16, wf('s1.0') + 10, 0, 1, easeInOut);
  const us = TOWNS.pierrefontaine;
  const A = proj(us.lon, us.lat, V), B = proj(6.08, 47.33, V);
  const M: [number, number] = [(A[0] + B[0]) / 2 + 10, (A[1] + B[1]) / 2 + 30];
  const go = lerp(frame, cf('meet') - 44, cf('meet'), 0, 1, easeInOut);
  const pa = [A[0] + (M[0] - A[0]) * go, A[1] + (M[1] - A[1]) * go], pb = [B[0] + (M[0] - B[0]) * go, B[1] + (M[1] - B[1]) * go];
  const met = lerp(frame, cf('meet'), cf('meet') + 8, 0, 1);
  const pin = spr(frame, cf('meet'), { damping: 11, stiffness: 170 });
  const pulse = ((frame - cf('meet')) % 50) / 50;
  // partie 2
  const act = spr(frame, cf('act') - 4, { damping: 15, stiffness: 120 });
  const fac = spr(frame, cf('facon') - 4, { damping: 15, stiffness: 120 });
  const merge = lerp(frame, cf('build') - 6, cf('build') + 20, 0, 1, easeInOut);
  const com = spr(frame, cf('build') + 8, { damping: 15, stiffness: 120 });
  const done = lerp(frame, cf('done'), cf('done') + 8, 0, 1);
  const out = lerp(frame, ec - 16, ec + 6, 0, 1, easeInOut);
  return (
    <>
      <Background cam={{ y: -frame * 0.25 }} glow={0.3 * draw * (1 - mapOut) + 0.4 * com * (1 - lerp(frame, ec, ec + 30, 0, 1))} />
      {/* 1. le Doubs : on peut se rencontrer */}
      {mapOut < 1 && frame >= cf('map') - 8 && (
        <div style={{ position: 'absolute', inset: 0, opacity: 1 - mapOut, transform: `scale(${1 + draw * 0.03 - mapOut * 0.06})`, transformOrigin: '540px 870px', filter: mapOut > 0.01 ? `blur(${mapOut * 8}px)` : undefined }}>
          <svg viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
            <defs><linearGradient id="w14f" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="rgba(8,123,255,0.30)" /><stop offset="1" stopColor="rgba(0,168,255,0.10)" /></linearGradient></defs>
            <path d={pathOf(DOUBS, V)} fill="url(#w14f)" fillOpacity={draw} stroke={C.blue} strokeWidth={4} pathLength={1} strokeDasharray={`${draw} 1`} style={{ filter: 'drop-shadow(0 0 10px rgba(8,123,255,0.9))' }} />
            {frame >= cf('meet') - 44 && (
              <path d={`M${A[0]} ${A[1]} L${pa[0]} ${pa[1]} M${B[0]} ${B[1]} L${pb[0]} ${pb[1]}`} stroke={C.light} strokeWidth={3} strokeDasharray="2 12" strokeLinecap="round" fill="none" opacity={0.8} />
            )}
          </svg>
          <TownDot x={pa[0]} y={pa[1]} label="Nous" p={lerp(frame, cf('map') + 26, cf('map') + 40, 0, 1) * (1 - met)} main side="r" />
          <TownDot x={pb[0]} y={pb[1]} label="Vous" p={lerp(frame, cf('map') + 36, cf('map') + 50, 0, 1) * (1 - met)} side="l" />
          {frame >= cf('meet') && (
            <div style={{ position: 'absolute', left: M[0], top: M[1] }}>
              <div style={{ position: 'absolute', left: -60, top: -60, width: 120, height: 120, borderRadius: '50%', border: `3px solid ${C.light}`, transform: `scale(${0.3 + pulse * 1.3})`, opacity: (1 - pulse) * 0.8 }} />
              <div style={{ position: 'absolute', left: -46, top: -100 + (1 - pin) * -80, width: 92, height: 92, transform: `scale(${pin})`, transformOrigin: '50% 100%' }}>
                <IPin size={92} color={C.white} stroke={2} />
              </div>
              <div style={{ position: 'absolute', left: -14, top: -14, width: 28, height: 28, borderRadius: 14, background: C.blue, border: '3px solid #fff', boxShadow: `0 0 30px ${C.blue}` }} />
            </div>
          )}
          <Mention y={1196} text="Schéma indicatif" opacity={draw} />
        </div>
      )}
      <Pill cx={540} y={1254} at={cf('label')} out={wf('s1.0') - 14} icon={IUsers} label="Réseaux sociaux" size={34} />
      <Pill cx={540} y={1352} at={cf('rdv')} out={wf('s1.0') - 14} icon={ICal} label="Rendez-vous selon vos besoins" size={32} />
      {/* 2. on découvre, on construit ensemble */}
      {frame >= cf('act') - 6 && frame < ec + 8 && (
        <>
          <Card y={660} p={act} out={clamp(merge * 1.3)} I={IShop} t="Votre activité" dy={merge * 220} ds={merge * 0.3} />
          <Card y={830} p={fac} out={clamp(merge * 1.3)} I={IHand} t="Votre façon de travailler" dy={merge * 80} ds={merge * 0.3} />
        </>
      )}
      {frame >= cf('build') && (
        <div style={{ position: 'absolute', left: 170, top: 760 + (1 - com) * 120, width: 740, height: 470, borderRadius: 36, ...glass(0.7), opacity: clamp(com * 2) * (1 - out), transform: `scale(${0.9 + 0.1 * com})`, filter: out > 0.01 ? `blur(${out * 8}px)` : undefined, boxShadow: `0 30px 70px rgba(0,0,0,0.55), 0 0 ${60 * done}px rgba(8,123,255,0.5)` }}>
          <div style={{ position: 'absolute', left: 40, top: 36, fontFamily: TITLE, fontWeight: 800, fontSize: 42, color: C.white, letterSpacing: -1 }}>Votre communication</div>
          <div style={{ position: 'absolute', left: 40, top: 98, width: 90, height: 6, borderRadius: 3, background: C.blue }} />
          {[{ I: IImage, t: 'Publications' }, { I: IPlay, t: 'Reels' }, { I: IText, t: 'Messages' }].map(({ I, t }, i) => {
            const p = spr(frame, cf('build') + 20 + i * 7, { damping: 13, stiffness: 160 });
            return (
              <div key={t} style={{ position: 'absolute', left: 40 + i * 226, top: 140, width: 206, height: 190, borderRadius: 24, background: 'rgba(8,123,255,0.12)', border: '1.5px solid rgba(8,123,255,0.4)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, opacity: clamp(p * 2), transform: `translateY(${(1 - p) * 30}px)` }}>
                <I size={58} color={C.light} stroke={1.8} />
                <div style={{ fontFamily: TEXT, fontWeight: 700, fontSize: 25, color: C.white }}>{t}</div>
              </div>
            );
          })}
          {/* ensemble : vous + nous */}
          <div style={{ position: 'absolute', left: 40, right: 40, top: 360, height: 76, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 18, fontFamily: TITLE, fontWeight: 800, fontSize: 30, color: C.white }}>
            <div style={{ padding: '12px 26px', borderRadius: 30, background: 'rgba(247,249,252,0.08)' }}>Vous</div>
            <div style={{ width: 110 * clamp(com * 1.2 - 0.2), height: 4, borderRadius: 2, background: C.light, boxShadow: `0 0 12px ${C.light}` }} />
            <div style={{ width: 60, height: 60, borderRadius: 30, background: done > 0.5 ? `linear-gradient(135deg, ${C.blue}, ${C.light})` : 'rgba(8,123,255,0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${0.85 + 0.15 * done})` }}>
              {done > 0.5 ? <ICheck size={32} color="#fff" stroke={3} /> : <IUsers size={30} color={C.light} stroke={2} />}
            </div>
            <div style={{ width: 110 * clamp(com * 1.2 - 0.2), height: 4, borderRadius: 2, background: C.light, boxShadow: `0 0 12px ${C.light}` }} />
            <div style={{ padding: '12px 26px', borderRadius: 30, background: 'rgba(247,249,252,0.08)' }}>Nous</div>
          </div>
        </div>
      )}
      <Kinetic top={262} size={66} letter={-1.8} out={wf('s0:on') - 6} words={[{ t: 'Pour vos', at: wf('s0.0') }, { t: 'réseaux sociaux,', at: wf('s0:reseaux') - 4, color: C.blue, br: true }]} />
      <Kinetic top={262} size={64} letter={-1.8} out={wf('s1.0') - 8} glow words={[{ t: 'On peut', at: wf('s0:on') }, { t: 'se rencontrer,', at: wf('s0:se') - 2, color: C.blue, br: true }, { t: 'selon vos besoins.', at: wf('s0:selon') - 4, br: true }]} />
      <Kinetic top={262} size={68} letter={-2} out={cf('build') - 12} words={[{ t: 'On découvre…', at: wf('s1.0') }]} />
      <Kinetic top={262} size={68} letter={-2} out={ec - 14} glow words={[{ t: 'On construit', at: wf('s1:construit') - 10 }, { t: 'ensemble.', at: wf('s1:ensemble') - 6, color: C.blue, br: true }]} />
      <EndCard at={ec} />
    </>
  );
};

export const W14: React.FC<{ safe?: boolean; cover?: string }> = ({ safe, cover }) => (
  <Shell tl={tlData as unknown as Timeline} safe={safe} cover={cover}><Scene /></Shell>
);
