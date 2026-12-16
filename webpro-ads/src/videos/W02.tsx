import React from 'react';
import { useCurrentFrame } from 'remotion';
import tlData from '../../data/timeline/w02.json';
import { Shell } from '../components/Shell';
import { Background } from '../components/Background';
import { Kinetic } from '../components/Kinetic';
import { TraceLine } from '../components/TraceLine';
import { Phone, DemoTag } from '../components/Devices';
import { MenuiserieMobile } from '../components/Mockups';
import { EndCard } from '../components/EndCard';
import { CallScreen, Ripple, Touch } from '../components/Kit2';
import { useTL, Timeline } from '../lib/timeline';
import { spr, lerp, inOut, easeInOut, clamp } from '../lib/anim';
import { C } from '../theme';

const SCROLL = 170;        // défilement qui amène le bouton « Appeler » au centre de l'écran
const BY = 922 - SCROLL;  // centre vertical du bouton (repère de l'écran 390×844)
const RING = 'M 540 440 C 830 440, 870 760, 870 900 C 870 1110, 760 1350, 540 1350 C 320 1350, 210 1110, 210 900 C 210 690, 250 440, 540 440';

const Scene: React.FC = () => {
  const frame = useCurrentFrame();
  const { wf, cf, f, tl } = useTL();
  const ec = f(tl.endcard);
  const ph = spr(frame, 4, { damping: 18, stiffness: 80 });
  const scroll = lerp(frame, cf('scroll'), cf('scroll') + 50, 0, SCROLL, easeInOut);
  const focus = lerp(frame, cf('focus') - 6, cf('focus') + 20, 0, 1, easeInOut);
  const unfocus = lerp(frame, cf('call') - 4, cf('call') + 18, 0, 1, easeInOut);
  const dim = focus * (1 - unfocus);
  const press = Math.max(0, lerp(frame, cf('clic') - 4, cf('clic') + 3, 0, 1) - lerp(frame, cf('clic') + 6, cf('clic') + 16, 0, 1));
  const touchO = inOut(frame, cf('clic') - 16, cf('clic') + 14, 10, 12);
  const touchY = lerp(frame, cf('clic') - 16, cf('clic') - 2, BY + 90, BY, easeInOut);
  const call = lerp(frame, cf('call') - 6, cf('call') + 16, 0, 1, easeInOut);
  const callSecs = (frame - cf('call')) / 60;
  const zoom = lerp(frame, cf('focus') - 10, cf('focus') + 26, 0, 1, easeInOut) * (1 - lerp(frame, cf('simple') - 10, cf('simple') + 24, 0, 1, easeInOut));
  const phOut = lerp(frame, ec - 16, ec + 10, 0, 1, easeInOut);
  const scale = (0.94 + zoom * 0.1) * (1 - phOut * 0.2);
  const y = (1 - ph) * 1000 + 910;
  return (
    <>
      <Background cam={{ y: -frame * 0.25, s: 1 + zoom * 0.04 }} dim={dim * 0.35} glow={lerp(frame, cf('simple'), cf('simple') + 30, 0, 0.7) * (1 - lerp(frame, ec, ec + 30, 0, 0.7)) + call * 0.25} />
      {frame < ec + 12 && (
        <Phone x={540} y={y} scale={scale} ry={-8 + ph * 5 + Math.sin(frame / 75) * 2 * (1 - zoom)} rx={5 * (1 - zoom)} opacity={clamp(ph * 2) * (1 - phOut)} blur={phOut * 12} sweepAt={cf('call') + 6}>
          <div style={{ position: 'absolute', inset: 0, opacity: 1 - call }}>
            <MenuiserieMobile scroll={scroll} highlight={{ call: focus * (1 - call) }} />
            {/* tout s'efface sauf le bouton */}
            <div style={{ position: 'absolute', inset: 0, background: 'rgba(5,6,8,0.62)', opacity: dim, zIndex: 3,
              WebkitMaskImage: `radial-gradient(ellipse 190px 48px at 195px ${BY}px, transparent 96%, #000 100%)`, maskImage: `radial-gradient(ellipse 190px 48px at 195px ${BY}px, transparent 96%, #000 100%)` }} />
            <Ripple at={cf('clic')} x={195} y={BY} r={70} />
            <Touch x={210} y={touchY + 8} o={touchO} press={press} />
          </div>
          {call > 0 && (
            <div style={{ position: 'absolute', inset: 0, opacity: call, transform: `scale(${0.94 + 0.06 * call})` }}>
              <CallScreen secs={callSecs} name="Menuiserie Exemple" initials="ME" connected={lerp(frame, cf('call') + 20, cf('call') + 22, 0, 1)} />
            </div>
          )}
        </Phone>
      )}
      <DemoTag y={1404} opacity={inOut(frame, 30, ec - 20, 20, 16) * (1 - zoom * 0.6)} />
      <TraceLine d={RING} start={cf('simple')} dur={44} tail={1} width={5} fadeOut={ec - 14} />
      <Kinetic top={262} size={70} letter={-2} out={wf('s1.0') - 6} words={[{ t: 'Un client', at: wf('s0.0') }, { t: 'vous trouve.', at: wf('s0:vous'), color: C.blue, br: true }]} />
      <Kinetic top={262} size={70} letter={-2} out={wf('s2.0') - 6} words={[{ t: 'Il veut', at: wf('s1.0') }, { t: 'vous appeler.', at: wf('s1:vous'), color: C.blue, br: true }]} />
      <Kinetic top={262} size={70} letter={-2} out={cf('clic') - 8} glow words={[{ t: 'Un seul', at: wf('s2:un') }, { t: 'bouton.', at: wf('s2:bouton'), color: C.blue }]} />
      <Kinetic top={262} size={70} letter={-2} out={wf('s4.0') - 8} words={[{ t: 'Un clic,', at: wf('s3:clic') }, { t: 'en ligne.', at: wf('s3:ligne'), color: C.blue, br: true }]} />
      <Kinetic top={262} size={76} letter={-2} out={ec - 14} glow words={[{ t: 'Simple', at: wf('s4.0') }, { t: 'et clair.', at: wf('s4:et'), color: C.blue }]} />

      <EndCard at={ec} />
    </>
  );
};

export const W02: React.FC<{ safe?: boolean; cover?: string }> = ({ safe, cover }) => (
  <Shell tl={tlData as unknown as Timeline} safe={safe} cover={cover}><Scene /></Shell>
);
