import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import tlData from '../../data/timeline/w01.json';
import { Shell } from '../components/Shell';
import { Background } from '../components/Background';
import { Kinetic } from '../components/Kinetic';
import { Phone, DemoTag } from '../components/Devices';
import { EndCard } from '../components/EndCard';
import { Storefront, ShopMobile, Pill } from '../components/Kit2';
import { IGrid, IClock, IPhone, IMoon } from '../components/Icons';
import { useTL, Timeline } from '../lib/timeline';
import { spr, lerp, inOut, easeInOut, clamp } from '../lib/anim';
import { C, TITLE } from '../theme';

const Digits: React.FC<{ text: string; y: number; o: number }> = ({ text, y, o }) => (
  <div style={{ position: 'absolute', left: 150, width: 780, top: 262 + y, textAlign: 'center', fontFamily: TITLE, fontWeight: 800, fontSize: 168, letterSpacing: -6, color: '#C9D2E0', opacity: o, fontVariantNumeric: 'tabular-nums' }}>{text}</div>
);

const Scene: React.FC = () => {
  const frame = useCurrentFrame();
  const { wf, cf, f, tl } = useTL();
  const ec = f(tl.endcard);
  const flip = lerp(frame, cf('flip'), cf('flip') + 16, 0, 1, easeInOut);
  const clockOut = lerp(frame, wf('s1.0') - 22, wf('s1.0') + 4, 0, 1, easeInOut);
  // la boutique ferme : lumière qui s'éteint, rideau qui descend
  const lightOff = lerp(frame, cf('shutter') - 10, cf('shutter') + 14, 0, 1, easeInOut);
  const shutter = lerp(frame, cf('shutter'), cf('shutterEnd'), 0, 1, (t) => 1 - Math.pow(1 - t, 2.2));
  const shopIn = spr(frame, 0, { damping: 20, stiffness: 60 });
  // bascule vers le site
  const sw = lerp(frame, cf('site') - 8, cf('site') + 26, 0, 1, easeInOut);
  const ph = spr(frame, cf('site') - 4, { damping: 17, stiffness: 85 });
  const phOut = lerp(frame, ec - 16, ec + 10, 0, 1, easeInOut);
  const allDone = lerp(frame, cf('tout'), cf('tout') + 10, 0, 1);
  const night = 1 - sw * 0.75;
  const outPills = ec - 20;
  return (
    <>
      <Background tint={night * 0.9} dim={night * 0.55} glow={sw * 0.55 * (1 - lerp(frame, ec, ec + 30, 0, 0.8))} cam={{ y: -frame * 0.22, s: 1 + sw * 0.04 }} />
      {/* horloge 23:59 → 00:00 */}
      {frame < wf('s1.0') + 8 && (<>
        <Digits text="23:59" y={-flip * 60} o={(1 - flip) * (1 - clockOut) * clamp(frame / 18)} />
        <Digits text="00:00" y={(1 - flip) * 60} o={flip * (1 - clockOut)} />
      </>)}
      {/* façade */}
      {sw < 1 && (
        <AbsoluteFill style={{ opacity: clamp(shopIn * 1.4) * (1 - sw), filter: sw > 0.01 ? `blur(${sw * 14}px)` : undefined }}>
          <div style={{ position: 'absolute', left: 540 - 380, top: 560 + (1 - shopIn) * 120, transform: `scale(${0.9 - sw * 0.12 + frame * 0.00012})`, transformOrigin: '380px 450px' }}>
            <Storefront shutter={shutter} light={1 - lightOff * 0.85} night={1} sign={lightOff > 0.5 ? 'closed' : 'open'} />
          </div>
          {/* reflet au sol de la vitrine */}
          <div style={{ position: 'absolute', left: 540 - 300, top: 1330, width: 600, height: 120, borderRadius: '50%', background: `radial-gradient(ellipse, rgba(255,200,130,${0.22 * (1 - lightOff)}), rgba(255,200,130,0) 70%)` }} />
        </AbsoluteFill>
      )}
      <Kinetic top={262} size={64} letter={-1.5} out={cf('site') - 10} words={[
        { t: 'Boutique', at: wf('s1:boutique') }, { t: 'fermée…', at: wf('s1:fermee'), color: 'rgba(247,249,252,0.55)' },
      ]} />
      <Kinetic top={262} size={70} letter={-2} out={cf('tout') - 8} glow words={[
        { t: 'Votre site,', at: wf('s1:site') }, { t: 'reste ouvert.', at: wf('s1:reste'), color: C.blue, br: true },
      ]} />
      {/* téléphone : le site, ouvert */}
      {frame >= cf('site') - 6 && frame < ec + 12 && (
        <Phone x={540 + (1 - ph) * 380} y={905 + (1 - ph) * 260} scale={0.94 * (1 - phOut * 0.2)} ry={-10 + ph * 6 + Math.sin(frame / 80) * 2} rx={5} rz={(1 - ph) * 8}
          opacity={clamp(ph * 2) * (1 - phOut)} blur={phOut * 12} sweepAt={cf('site') + 16}>
          <ShopMobile night hl={{ services: inOut(frame, cf('services'), cf('hours') - 4, 12, 14), hours: inOut(frame, cf('hours'), cf('contact') - 4, 12, 14), contact: inOut(frame, cf('contact'), cf('tout') + 30, 12, 14) }} />
        </Phone>
      )}
      <DemoTag y={1372} opacity={inOut(frame, cf('site') + 10, ec - 20, 20, 16)} />
      {/* repères */}
      <Pill x={122} y={560} at={cf('services')} out={outPills} icon={IGrid} label="Services" side={-1} float={1} done={allDone} />
      <Pill x={626} y={790} at={cf('hours')} out={outPills + 3} icon={IClock} label="Horaires" side={1} float={2} done={allDone} />
      <Pill x={148} y={1020} at={cf('contact')} out={outPills + 6} icon={IPhone} label="Contact" side={-1} float={3} done={allDone} />
      <Kinetic top={262} size={70} letter={-2} out={ec - 14} glow words={[
        { t: 'Tout est là,', at: wf('s2:tout') }, { t: 'à toute heure.', at: wf('s2:a'), color: C.blue, br: true },
      ]} />
      {frame >= cf('tout') && frame < ec && (() => { const p = spr(frame, cf('tout') + 6, { damping: 13, stiffness: 140 }); return (
        <div style={{ position: 'absolute', left: 540 + 250, top: 470, width: 96, height: 96, borderRadius: 48, ...{ background: `linear-gradient(135deg, ${C.blue}, ${C.light})` }, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${p})`, opacity: lerp(frame, ec - 18, ec - 4, 1, 0), boxShadow: '0 0 40px rgba(8,123,255,0.6)' }}>
          <IMoon size={50} color="#fff" stroke={2} />
        </div>
      ); })()}
      <EndCard at={ec} />
    </>
  );
};

export const W01: React.FC<{ safe?: boolean; cover?: string }> = ({ safe, cover }) => (
  <Shell tl={tlData as unknown as Timeline} safe={safe} cover={cover}><Scene /></Shell>
);
