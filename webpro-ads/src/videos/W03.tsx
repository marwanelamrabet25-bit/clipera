import React from 'react';
import { useCurrentFrame } from 'remotion';
import tlData from '../../data/timeline/w03.json';
import { Shell } from '../components/Shell';
import { Background } from '../components/Background';
import { Kinetic } from '../components/Kinetic';
import { Phone, DemoTag } from '../components/Devices';
import { MenuiserieMobile } from '../components/Mockups';
import { EndCard } from '../components/EndCard';
import { OldSiteMobile, Pill } from '../components/Kit2';
import { ISparkle, IText, IMobile } from '../components/Icons';
import { useTL, Timeline } from '../lib/timeline';
import { spr, lerp, inOut, easeInOut, clamp } from '../lib/anim';
import { C, TEXT } from '../theme';

const Tag: React.FC<{ x: number; text: string; o: number; blue?: boolean }> = ({ x, text, o, blue }) => (
  <div style={{ position: 'absolute', left: x, top: 128, padding: '7px 14px', borderRadius: 16, background: blue ? C.blue : 'rgba(17,20,25,0.85)', color: '#fff', fontFamily: TEXT, fontWeight: 700, fontSize: 15, letterSpacing: 1, textTransform: 'uppercase', opacity: o, zIndex: 6 }}>{text}</div>
);

const Scene: React.FC = () => {
  const frame = useCurrentFrame();
  const { wf, cf, f, tl } = useTL();
  const ec = f(tl.endcard);
  const ph = spr(frame, 4, { damping: 18, stiffness: 80 });
  const shake = Math.sin(frame * 1.7) * 3 * inOut(frame, wf('s0:vieux') - 4, wf('s0:vieux') + 16, 4, 10);
  // curseur avant / après (0 → 390 px), retour au milieu pour comparer, puis tout neuf
  const slide = lerp(frame, cf('slide'), cf('slideEnd'), 0, 1, easeInOut);
  const back = lerp(frame, cf('compare'), cf('compare') + 22, 0, 1, easeInOut);
  const fin = lerp(frame, cf('mieux'), cf('mieux') + 22, 0, 1, easeInOut);
  const hx = 390 * slide - 195 * back + 195 * fin;
  const handleO = clamp(slide * 8) * (1 - lerp(frame, cf('design') - 10, cf('design'), 0, 1)) + inOut(frame, cf('compare') - 4, cf('mieux') + 18, 8, 10);
  const tags = inOut(frame, cf('compare') + 8, cf('mieux') + 6, 10, 10);
  const scroll = lerp(frame, cf('nav') - 10, cf('nav') + 40, 0, 230, easeInOut) * (1 - lerp(frame, cf('compare') - 20, cf('compare') + 10, 0, 1, easeInOut));
  const phOut = lerp(frame, ec - 16, ec + 10, 0, 1, easeInOut);
  const glow = lerp(frame, cf('mieux'), cf('mieux') + 30, 0, 0.8) * (1 - lerp(frame, ec, ec + 30, 0, 0.8));
  const old = 1 - slide;
  const outP = cf('compare') - 10;
  return (
    <>
      <Background cam={{ y: -frame * 0.25, s: 1 + slide * 0.03 }} tint={old * 0.55} dim={old * 0.25} glow={glow + slide * 0.2} />
      {frame < ec + 12 && (
        <Phone x={540 + shake} y={(1 - ph) * 1000 + 910} scale={0.94 * (1 - phOut * 0.2)} ry={-8 + ph * 5 + Math.sin(frame / 75) * 2} rx={5} opacity={clamp(ph * 2) * (1 - phOut)} blur={phOut * 12} sweepAt={cf('mieux') + 4}>
          <div style={{ position: 'absolute', inset: 0, filter: 'sepia(0.35) contrast(0.92)' }}><OldSiteMobile /></div>
          <div style={{ position: 'absolute', inset: 0, clipPath: `inset(0 ${390 - hx}px 0 0)` }}><MenuiserieMobile scroll={scroll} /></div>
          {/* poignée du comparateur */}
          <div style={{ position: 'absolute', left: hx - 2, top: 0, width: 4, height: 844, background: `linear-gradient(180deg, ${C.blue}, ${C.light})`, boxShadow: '0 0 18px rgba(8,123,255,0.9)', opacity: handleO, zIndex: 5 }}>
            <div style={{ position: 'absolute', left: -26, top: 400, width: 56, height: 56, borderRadius: 28, background: C.blue, border: '3px solid #fff', boxShadow: '0 6px 20px rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontFamily: TEXT, fontWeight: 700, fontSize: 22 }}>‹ ›</div>
          </div>
          <Tag x={22} text="Après" o={tags} blue />
          <Tag x={292} text="Avant" o={tags} />
        </Phone>
      )}
      <DemoTag y={1404} opacity={inOut(frame, 30, ec - 20, 20, 16)} />
      <Pill x={112} y={560} size={36} at={cf('design')} out={outP} icon={ISparkle} label="Design clair" side={-1} float={1} />
      <Pill x={500} y={790} size={36} at={cf('textes')} out={outP + 3} icon={IText} label="Textes lisibles" side={1} float={2} />
      <Pill x={118} y={1030} size={36} at={cf('nav')} out={outP + 6} icon={IMobile} label="Navigation mobile" side={-1} float={3} />
      <Kinetic top={262} size={70} letter={-2} out={cf('slide') - 8} words={[{ t: 'Un coup', at: wf('s0:coup') }, { t: 'de vieux ?', at: wf('s0:de'), color: 'rgba(247,249,252,0.55)', br: true }]} />
      <Kinetic top={262} size={70} letter={-2} out={outP} glow words={[{ t: 'Remis', at: wf('s1:remet') }, { t: 'à neuf.', at: wf('s1:neuf'), color: C.blue }]} />
      <Kinetic top={262} size={70} letter={-2} out={ec - 14} glow words={[{ t: 'Votre image,', at: wf('s2.0') }, { t: 'en mieux.', at: wf('s2:en'), color: C.blue, br: true }]} />
      <EndCard at={ec} />
    </>
  );
};

export const W03: React.FC<{ safe?: boolean; cover?: string }> = ({ safe, cover }) => (
  <Shell tl={tlData as unknown as Timeline} safe={safe} cover={cover}><Scene /></Shell>
);
