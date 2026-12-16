import React from 'react';
import { useCurrentFrame } from 'remotion';
import tlData from '../../data/timeline/w04.json';
import { Shell } from '../components/Shell';
import { Background } from '../components/Background';
import { Kinetic } from '../components/Kinetic';
import { Phone, Laptop, DemoTag } from '../components/Devices';
import { BakeryScreen, Loaf, Croissant, Baguette } from '../components/Bakery';
import { EndCard } from '../components/EndCard';
import { Pill, Touch } from '../components/Kit2';
import { IEye, IHand } from '../components/Icons';
import { useTL, Timeline } from '../lib/timeline';
import { spr, lerp, inOut, easeInOut, clamp } from '../lib/anim';
import { C } from '../theme';

const R = { wire: 1, identity: 1, photos: 1, services: 1, text: 1 };

const Scene: React.FC = () => {
  const frame = useCurrentFrame();
  const { wf, cf, f, tl } = useTL();
  const ec = f(tl.endcard);
  const lp = spr(frame, 2, { damping: 20, stiffness: 70 });
  const away = lerp(frame, cf('phone') - 6, cf('phone') + 30, 0, 1, easeInOut);
  const ph = spr(frame, cf('phone') - 2, { damping: 17, stiffness: 85 });
  const phOut = lerp(frame, ec - 16, ec + 10, 0, 1, easeInOut);
  const lisible = inOut(frame, cf('lisible'), cf('pouce') - 2, 12, 14);
  const zone = inOut(frame, cf('pouce') - 4, ec - 20, 16, 16);
  // deux balayages du pouce
  const sw1 = lerp(frame, cf('swipe'), cf('swipe') + 26, 0, 1, easeInOut);
  const sw2 = lerp(frame, cf('swipe') + 40, cf('swipe') + 66, 0, 1, easeInOut);
  const scroll = (sw1 + sw2) * 66;
  const swp = frame < cf('swipe') + 34 ? sw1 : sw2;
  const touchO = inOut(frame, cf('swipe') - 8, cf('swipe') + 66, 8, 10) * (frame > cf('swipe') + 28 && frame < cf('swipe') + 38 ? 0.25 : 1);
  const glow = lerp(frame, cf('impec'), cf('impec') + 30, 0, 0.7) * (1 - lerp(frame, ec, ec + 30, 0, 0.7));
  return (
    <>
      <Background cam={{ y: -frame * 0.25, s: 1 + away * 0.03 }} glow={glow} />
      {/* l'ordinateur passe au second plan */}
      {away < 1 && (
        <Laptop x={540 - away * 120} y={(1 - lp) * 600 + 860 - away * 160} scale={0.82 - away * 0.26} ry={8 - away * 14} rx={6} opacity={clamp(lp * 2) * (1 - away * 0.85)} blur={away * 10}>
          <BakeryScreen m={0} r={R} kd={1} km={1} />
        </Laptop>
      )}
      {frame >= cf('phone') - 4 && frame < ec + 12 && (
        <Phone x={540 + (1 - ph) * 300} y={905 + (1 - ph) * 500} scale={0.94 * (1 - phOut * 0.2)} ry={-8 + ph * 5 + Math.sin(frame / 75) * 2} rx={5} rz={(1 - ph) * -10}
          opacity={clamp(ph * 2) * (1 - phOut)} blur={phOut * 12} sweepAt={cf('impec')}>
          <div style={{ position: 'absolute', left: 0, top: -scroll, width: 390, height: 1100 }}>
            <BakeryScreen m={1} r={R} kd={1} km={1} />
            {/* suite de la page (galerie, contact) pour le défilement */}
            <div style={{ position: 'absolute', left: 0, top: 844, width: 390, height: 256, background: '#FBF4E8' }}>
              <div style={{ position: 'absolute', left: 20, right: 20, top: -4, height: 110, display: 'flex', gap: 10 }}>
                {['#F0D3A6', '#E3B47A', '#F6E3C4'].map((bg, i) => (
                  <div key={i} style={{ flex: 1, borderRadius: 14, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{[<Baguette w={84} />, <Loaf w={64} />, <Croissant w={70} />][i]}</div>
                ))}
              </div>
              <div style={{ position: 'absolute', left: 20, right: 20, top: 126, height: 56, borderRadius: 30, background: '#2B1A0F', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'Inter', sans-serif", fontWeight: 700, fontSize: 17 }}>Nous appeler</div>
            </div>
          </div>
          {/* lisible : cadre sur le titre */}
          <div style={{ position: 'absolute', left: 12, top: 150, width: 366, height: 104, borderRadius: 16, border: `3px solid ${C.blue}`, boxShadow: '0 0 24px rgba(8,123,255,0.55)', opacity: lisible, transform: `scale(${0.96 + 0.04 * lisible})` }} />
          {/* zone du pouce */}
          <div style={{ position: 'absolute', inset: 0, opacity: zone * 0.9, background: 'radial-gradient(ellipse 330px 420px at 300px 844px, rgba(8,123,255,0.34), rgba(8,123,255,0.12) 70%, rgba(8,123,255,0) 100%)', zIndex: 3 }} />
          <svg width={390} height={844} style={{ position: 'absolute', inset: 0, opacity: zone, zIndex: 3 }}>
            <path d="M 0 560 Q 160 400 390 430" fill="none" stroke={C.light} strokeWidth={3} strokeDasharray="10 10" strokeDashoffset={-frame * 0.8} />
          </svg>
          <Touch x={290} y={720 - swp * 260} o={touchO} press={0.4} />
        </Phone>
      )}
      <DemoTag y={1404} opacity={inOut(frame, 20, ec - 20, 20, 16)} />
      <Pill x={110} y={590} at={cf('lisible')} out={ec - 20} icon={IEye} label="Lisible" side={-1} float={1} />
      <Pill x={480} y={1060} size={36} at={cf('pouce')} out={ec - 17} icon={IHand} label="Du bout du pouce" side={1} float={2} />
      <Kinetic top={262} size={70} letter={-2} out={cf('phone') - 6} words={[{ t: 'On vous', at: wf('s0:on') }, { t: 'découvre…', at: wf('s0:decouvre'), br: true }]} />
      <Kinetic top={262} size={70} letter={-2} out={wf('s1.0') - 6} words={[{ t: "D'abord", at: wf("s0:d'abord") }, { t: 'sur un', at: wf('s0:sur') }, { t: 'téléphone.', at: wf('s0:telephone'), color: C.blue, br: true }]} />
      <Kinetic top={262} size={70} letter={-2} out={ec - 14} glow words={[{ t: 'Votre site,', at: wf('s1.0') }, { t: 'impeccable.', at: wf('s1:impeccable'), color: C.blue, br: true }]} />
      <EndCard at={ec} />
    </>
  );
};

export const W04: React.FC<{ safe?: boolean; cover?: string }> = ({ safe, cover }) => (
  <Shell tl={tlData as unknown as Timeline} safe={safe} cover={cover}><Scene /></Shell>
);
