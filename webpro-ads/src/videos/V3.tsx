import React from 'react';
import { useCurrentFrame } from 'remotion';
import tlData from '../../data/timeline/v3.json';
import { Shell } from '../components/Shell';
import { Background } from '../components/Background';
import { Kinetic } from '../components/Kinetic';
import { TraceLine } from '../components/TraceLine';
import { Laptop, DemoTag } from '../components/Devices';
import { BakeryScreen, MorphDevice } from '../components/Bakery';
import { EndCard } from '../components/EndCard';
import { ICheck } from '../components/Icons';
import { useTL, Timeline } from '../lib/timeline';
import { spr, lerp, inOut, easeInOut, clamp } from '../lib/anim';
import { C } from '../theme';

const KD = 0.58, KM = 0.95;
const FULL = { wire: 1, identity: 1, photos: 1, services: 1, text: 1 };

const Scene: React.FC = () => {
  const frame = useCurrentFrame();
  const { wf, cf, f, tl } = useTL();
  const ec = f(tl.endcard);
  const g = (id: string, d = 26) => lerp(frame, cf(id), cf(id) + d, 0, 1, easeInOut);
  const r = {
    wire: lerp(frame, cf('wire') + 20, cf('wire') + 60, 0, 1),
    identity: g('identity'), photos: g('photos', 30), services: g('services', 34),
    text: lerp(frame, cf('text'), wf('s2:faites', 'end') + 10, 0, 1, (t) => t),
  };
  const m = lerp(frame, cf('morph'), cf('morph') + 50, 0, 1, easeInOut);
  const enter = spr(frame, 0, { damping: 20, stiffness: 70 });
  const duo = lerp(frame, cf('duo'), cf('duo') + 44, 0, 1, easeInOut);
  const out = lerp(frame, ec - 16, ec + 12, 0, 1, easeInOut);
  // contour du navigateur tracé par la ligne (ordinateur, centré y=820)
  const sw = 1280 * KD, sh = 800 * KD, x0 = 540 - sw / 2, y0 = 820 - sh / 2;
  const FRAME = `M ${x0} ${y0 + 20} L ${x0} ${y0 + sh} L ${x0 + sw} ${y0 + sh} L ${x0 + sw} ${y0} L ${x0} ${y0} L ${x0} ${y0 + 20}`;
  const fierP = spr(frame, cf('fier'), { damping: 11, stiffness: 160 });
  return (
    <>
      <Background cam={{ y: -frame * 0.3, x: duo * -40, s: 1 + frame / 7000 }} glow={duo * 0.5 * (1 - out)} />
      <Kinetic top={262} size={84} letter={-2.5} out={wf('s1.0') - 12} words={[{ t: 'Un site', at: wf('s0.0') }, { t: 'à votre', at: wf('s0:a'), br: true }, { t: 'image.', at: wf('s0:image'), color: C.blue }]} glow />
      <Kinetic top={290} size={70} letter={-2} out={cf('photos') - 8} words={[{ t: 'Votre', at: wf('s1.0') }, { t: 'identité', at: cf('identity'), color: C.blue }]} />
      <Kinetic top={290} size={70} letter={-2} out={cf('services') - 8} words={[{ t: 'Vos', at: wf('s1.2') }, { t: 'photos', at: cf('photos'), color: C.blue }]} />
      <Kinetic top={290} size={70} letter={-2} out={cf('text') - 8} words={[{ t: 'Vos', at: wf('s1.4') }, { t: 'services', at: cf('services'), color: C.blue }]} />
      <Kinetic top={262} size={64} letter={-1.5} lineHeight={1.08} out={cf('desk') - 10} words={[{ t: 'Une présentation', at: cf('text') }, { t: 'claire.', at: wf('s2:claire'), color: C.blue, br: true }]} />
      <Kinetic top={290} size={70} letter={-2} out={cf('morph') - 6} words={[{ t: 'Sur', at: wf('s3.0') }, { t: 'ordinateur,', at: wf('s3:ordinateur'), color: C.blue }]} />
      <Kinetic top={290} size={70} letter={-2} out={cf('duo') - 6} words={[{ t: 'et sur', at: wf('s3:et') }, { t: 'mobile.', at: wf('s3:mobile'), color: C.blue }]} />
      <Kinetic top={262} size={64} letter={-1.5} lineHeight={1.08} out={ec - 14} words={[{ t: 'Un site dont', at: wf('s4.0') }, { t: 'vous êtes', at: wf('s4:vous'), br: true }, { t: 'fier.', at: wf('s4:fier'), color: C.blue }]} glow />

      <TraceLine d={FRAME} start={cf('wire')} dur={60} tail={1} width={4} fadeOut={cf('identity') + 10} />

      {/* ordinateur en second plan lors du duo */}
      {frame >= cf('duo') - 2 && frame < ec + 14 && (
        <Laptop x={lerp(frame, cf('duo'), cf('duo') + 44, 380, 400, easeInOut)} y={760} scale={0.64} ry={14} rx={6} opacity={duo * 0.95 * (1 - out)} blur={2 + out * 10} shadow={0.8}>
          <BakeryScreen m={0} r={FULL} kd={1} km={1} />
        </Laptop>
      )}
      {frame < ec + 14 && (
        <MorphDevice kd={KD} km={KM} x={lerp(frame, cf('duo'), cf('duo') + 44, 540, 680, easeInOut)} y={(1 - enter) * 900 + lerp(frame, cf('morph'), cf('morph') + 50, 820, 800, easeInOut)}
          m={m} scale={(1 - duo * 0.2) * (1 - out * 0.25)} ry={-6 + Math.sin(frame / 80) * 2 - duo * 8} rx={4} opacity={clamp(enter * 2) * (1 - out)} sweepAt={cf('desk')}>
          <BakeryScreen m={m} r={r} kd={KD} km={KM} />
        </MorphDevice>
      )}
      {/* coche « fier » */}
      {frame >= cf('fier') - 2 && frame < ec + 10 && (
        <div style={{ position: 'absolute', left: 820 - 52, top: 430, width: 104, height: 104, borderRadius: 52, background: `linear-gradient(135deg, ${C.blue}, ${C.light})`, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${fierP})`, opacity: 1 - out, boxShadow: '0 0 50px rgba(8,123,255,0.6)' }}>
          <ICheck size={58} color="#fff" stroke={3} />
        </div>
      )}
      <DemoTag y={1250} opacity={inOut(frame, cf('identity'), ec - 18, 20, 16)} />
      <EndCard at={ec} />
    </>
  );
};

export const V3: React.FC<{ safe?: boolean; cover?: string }> = ({ safe, cover }) => (
  <Shell tl={tlData as unknown as Timeline} safe={safe} cover={cover}><Scene /></Shell>
);
