import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import tlData from '../../data/timeline/v1.json';
import { Shell } from '../components/Shell';
import { Background } from '../components/Background';
import { Kinetic, Label } from '../components/Kinetic';
import { TraceLine } from '../components/TraceLine';
import { Laptop, Phone, DemoTag } from '../components/Devices';
import { MenuiserieDesktop, MenuiserieMobile, BistrotProfile } from '../components/Mockups';
import { EndCard } from '../components/EndCard';
import { IPlane, IShop, IBag, IPin, IImage, IPlay, ISend } from '../components/Icons';
import { useTL, Timeline } from '../lib/timeline';
import { useOnScreen } from '../lib/timeline';
import { spr, lerp, inOut, easeInOut, clamp } from '../lib/anim';
import { C, TITLE, TEXT } from '../theme';

const RIDGE = 'M -40 760 C 120 700, 220 640, 330 668 S 520 760, 640 700 S 860 560, 1120 610';

const Scene: React.FC = () => {
  const frame = useCurrentFrame();
  const { wf, cf, f, tl } = useTL();
  const ec = f(tl.endcard);

  // --- A : savoir-faire
  const aOut = wf('s1.0') - 16;
  // --- B : métiers
  const bIn = wf('s1.0') - 6, bOut = wf('s2.0') - 14, ghost = wf('s1:encore');
  // --- C : Doubs / visible
  const cIn = wf('s2.0'), cOut = wf('s3.0') - 14;
  const glow = Math.min(lerp(frame, cIn, cIn + 50, 0, 1), lerp(frame, cOut, cOut + 30, 1, 0.15));
  // --- D : ordinateur + mobile
  const lapIn = cf('laptop'), phIn = cf('phone'), social = cf('social');
  // --- E : réseaux sociaux
  const chips = cf('chips');
  const phOut = ec - 14;

  // caméra : poussée lente + décalages aux transitions
  const cam = { x: lerp(frame, lapIn, social, 0, -60) , y: lerp(frame, 0, ec, 0, -120), s: 1 + frame / 6000 };

  const lap = spr(frame, lapIn, { damping: 18, stiffness: 90 });
  const lapOutP = lerp(frame, social - 10, social + 30, 0, 1, easeInOut);
  const ph = spr(frame, phIn, { damping: 17, stiffness: 95 });
  const toCenter = lerp(frame, social - 8, social + 34, 0, 1, easeInOut);
  const phOutP = lerp(frame, phOut, phOut + 24, 0, 1, easeInOut);
  const screenSwap = lerp(frame, social, social + 20, 0, 1);

  const trade = [
    { t: 'Artisans', icon: IPlane, at: wf('s1.0') },
    { t: 'Commerçants', icon: IShop, at: wf('s1.1') },
    { t: 'Indépendants', icon: IBag, at: wf('s1.2') },
  ];

  useOnScreen('Artisans Commerçants Indépendants', bIn, bOut);
  useOnScreen('visible', wf('s2:visible'), cOut);

  return (
    <>
      <Background cam={cam} glow={glow} />

      {/* A — ligne de crête + savoir-faire */}
      <TraceLine d={RIDGE} start={6} dur={80} tail={0.55} fadeOut={aOut} width={5} />
      <Kinetic top={800} size={92} out={aOut} words={[
        { t: 'Ici,', at: wf('s0.0') }, { t: 'on a du', at: wf('s0.1') },
        { t: 'savoir-faire.', at: wf('s0:savoir'), br: true, color: C.blue },
      ]} glow />

      {/* B — artisans, commerçants, indépendants… puis « invisibles » */}
      {frame >= bIn - 4 && frame < bOut + 24 && trade.map((r, i) => {
        const p = spr(frame, r.at - 4, { damping: 16, stiffness: 140 });
        const g = lerp(frame, ghost + i * 6, ghost + i * 6 + 30, 0, 1, easeInOut);
        const o = lerp(frame, bOut + i * 3, bOut + i * 3 + 18, 1, 0);
        const Icon = r.icon;
        return (
          <div key={i} style={{ position: 'absolute', left: 170, top: 560 + i * 170, display: 'flex', alignItems: 'center', gap: 34, opacity: clamp(p * 1.4) * o * (1 - g * 0.72), transform: `translateX(${(1 - p) * -80}px)`, filter: `blur(${(1 - clamp(p * 1.3)) * 8 + g * 2.5}px)` }}>
            <div style={{ width: 120, height: 120, borderRadius: 30, background: 'rgba(8,123,255,0.10)', border: `2px ${g > 0.3 ? 'dashed' : 'solid'} rgba(8,123,255,${0.55 - g * 0.25})`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: `0 0 ${40 * (1 - g)}px rgba(8,123,255,0.25)` }}>
              <Icon size={64} color={g > 0.3 ? 'rgba(247,249,252,0.5)' : C.light} stroke={1.8} />
            </div>
            <div style={{ fontFamily: TITLE, fontWeight: 800, fontSize: 74, letterSpacing: -2, color: g > 0.4 ? 'transparent' : C.white, WebkitTextStroke: g > 0.4 ? '2px rgba(247,249,252,0.55)' : undefined }}>{r.t}</div>
          </div>
        );
      })}

      {/* C — Doubs (25), visible */}
      {frame >= cIn - 4 && frame < cOut + 20 && (() => {
        const p = spr(frame, wf('s2:doubs') - 6, { damping: 15, stiffness: 130 });
        const o = lerp(frame, cOut, cOut + 16, 1, 0);
        return (
          <div style={{ position: 'absolute', left: 540 - 170, width: 340, top: 470, height: 76, borderRadius: 40, background: 'rgba(8,123,255,0.14)', border: '2px solid rgba(8,123,255,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14, opacity: clamp(p * 1.4) * o, transform: `scale(${0.8 + 0.2 * p})`, boxShadow: '0 0 40px rgba(8,123,255,0.3)' }}>
            <IPin size={34} color={C.light} /><span style={{ fontFamily: TEXT, fontWeight: 700, fontSize: 34, color: C.white, letterSpacing: 1 }}>Doubs (25)</span>
          </div>
        );
      })()}
      <Kinetic top={620} size={84} out={cOut} lineHeight={1.08} words={[
        { t: 'Votre', at: wf('s2:votre') }, { t: 'entreprise', at: wf('s2:entreprise') },
        { t: 'mérite', at: wf('s2:merite'), br: true }, { t: "d'être", at: wf("s2:d'etre") },
      ]} />
      {frame >= wf('s2:visible') - 4 && frame < cOut + 20 && (() => {
        const p = spr(frame, wf('s2:visible') - 3, { damping: 13, stiffness: 120 });
        const sweep = lerp(frame, wf('s2:visible') + 6, wf('s2:visible') + 50, -40, 140, easeInOut);
        const o = lerp(frame, cOut, cOut + 16, 1, 0);
        return (
          <div style={{ position: 'absolute', left: 150, width: 780, top: 820, textAlign: 'center', fontFamily: TITLE, fontWeight: 800, fontSize: 150, letterSpacing: -5, opacity: clamp(p * 1.5) * o, transform: `scale(${0.7 + 0.3 * p})`, filter: `blur(${(1 - clamp(p * 1.4)) * 10}px)`,
            backgroundImage: `linear-gradient(100deg, ${C.blue} 0%, ${C.blue} ${sweep - 25}%, #ffffff ${sweep}%, ${C.light} ${sweep + 12}%, ${C.blue} ${sweep + 35}%)`, WebkitBackgroundClip: 'text', color: 'transparent', textShadow: '0 0 60px rgba(8,123,255,0.35)' }}>visible.</div>
        );
      })()}

      {/* D — ordinateur puis mobile */}
      {frame >= lapIn - 2 && frame < social + 40 && (
        <Laptop x={520 + lerp(frame, phIn, phIn + 40, 0, -110, easeInOut) - lapOutP * 700} y={800 + (1 - lap) * 900} scale={0.86 - lerp(frame, phIn, phIn + 40, 0, 0.1, easeInOut)} ry={-14 + lap * 6} rx={8} opacity={clamp(lap * 2) * (1 - lapOutP)} blur={lapOutP * 10} sweepAt={wf('s3:sites')}>
          <MenuiserieDesktop scroll={lerp(frame, wf('s3:professionnels'), wf('s3:mobile'), 0, 330, easeInOut)} />
        </Laptop>
      )}
      {frame >= lapIn && frame < social + 10 && (
        <div style={{ position: 'absolute', top: 300, left: 0, right: 0, opacity: inOut(frame, wf('s3:sites') - 6, social - 14, 14, 14) }}>
          <Label style={{ textAlign: 'center' }}>Sites internet · ordinateur & mobile</Label>
        </div>
      )}
      {frame >= phIn - 2 && frame < phOut + 30 && (
        <Phone x={(1 - ph) * 520 + lerp(frame, social - 8, social + 34, 760, 540, easeInOut)} y={(1 - ph) * 60 + lerp(frame, social - 8, social + 34, 860, 790, easeInOut)}
          scale={(0.66 + toCenter * 0.24) * (1 - phOutP * 0.3)} ry={-16 + toCenter * 10 + Math.sin(frame / 50) * 2} rx={4} opacity={clamp(ph * 2) * (1 - phOutP)} blur={phOutP * 14}
          sweepAt={phIn + 6}>
          <div style={{ position: 'absolute', inset: 0, opacity: 1 - screenSwap }}><MenuiserieMobile scroll={lerp(frame, phIn + 20, social, 0, 120, easeInOut)} /></div>
          <div style={{ position: 'absolute', inset: 0, opacity: screenSwap }}><BistrotProfile reveal={(i) => clamp((frame - social - 10 - i * 5) / 14)} /></div>
        </Phone>
      )}
      <DemoTag y={1225} opacity={inOut(frame, lapIn + 20, phOut - 4, 20, 16)} />

      {/* E — publications, visuels, Reels */}
      {[
        { t: 'Publications', icon: ISend, at: chips, x: 120, y: 590, side: -1 },
        { t: 'Visuels', icon: IImage, at: wf('s4:visuels') - 4, x: 600, y: 790, side: 1 },
        { t: 'Reels', icon: IPlay, at: wf('s4:reels') - 4, x: 150, y: 990, side: -1 },
      ].map((c, i) => {
        const p = spr(frame, c.at, { damping: 14, stiffness: 150 });
        const o = lerp(frame, phOut - 6 + i * 2, phOut + 12 + i * 2, 1, 0);
        if (frame < c.at - 2) return null;
        return (
          <div key={i} style={{ position: 'absolute', left: c.x, top: c.y + Math.sin((frame + i * 40) / 40) * 8, height: 92, padding: '0 34px 0 22px', borderRadius: 48, display: 'flex', alignItems: 'center', gap: 16,
            background: 'linear-gradient(135deg, rgba(20,26,36,0.88), rgba(10,14,20,0.88))', border: '1.5px solid rgba(8,123,255,0.65)', boxShadow: '0 20px 50px rgba(0,0,0,0.55), 0 0 30px rgba(8,123,255,0.25)',
            opacity: clamp(p * 1.5) * o, transform: `translateX(${(1 - p) * 60 * c.side}px) scale(${0.85 + 0.15 * p})`, filter: `blur(${(1 - clamp(p * 1.5)) * 6}px)` }}>
            <div style={{ width: 56, height: 56, borderRadius: 28, background: `linear-gradient(135deg, ${C.blue}, ${C.light})`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><c.icon size={30} color="#fff" stroke={2.2} /></div>
            <span style={{ fontFamily: TITLE, fontWeight: 800, fontSize: 42, color: C.white, letterSpacing: -0.5 }}>{c.t}</span>
          </div>
        );
      })}

      {/* transition vers la fin : la ligne traverse l'écran */}
      <TraceLine d="M -60 1250 C 300 1180, 600 1050, 1140 860" start={phOut - 10} dur={34} tail={0.4} width={5} fadeOut={phOut + 26} />
      <EndCard at={ec} />
    </>
  );
};

export const V1: React.FC<{ safe?: boolean; cover?: string }> = ({ safe, cover }) => (
  <Shell tl={tlData as unknown as Timeline} safe={safe} cover={cover}><Scene /></Shell>
);
