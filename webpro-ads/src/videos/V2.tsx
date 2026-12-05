import React from 'react';
import { useCurrentFrame } from 'remotion';
import tlData from '../../data/timeline/v2.json';
import { Shell } from '../components/Shell';
import { Background } from '../components/Background';
import { Kinetic } from '../components/Kinetic';
import { TraceLine } from '../components/TraceLine';
import { Phone, DemoTag } from '../components/Devices';
import { SearchScreen, MenuiserieMobile } from '../components/Mockups';
import { EndCard } from '../components/EndCard';
import { ICheck, IImage, IClock, IPhone } from '../components/Icons';
import { useTL, Timeline } from '../lib/timeline';
import { spr, lerp, inOut, easeInOut, clamp } from '../lib/anim';
import { C, TITLE } from '../theme';

const QUERY = 'menuisier près de chez moi';
// anneau autour du téléphone (ellipse) pour « facile à trouver »
const RING = 'M 540 455 C 820 455, 860 760, 860 860 C 860 1060, 760 1265, 540 1265 C 320 1265, 220 1060, 220 860 C 220 660, 300 455, 540 455';

const Scene: React.FC = () => {
  const frame = useCurrentFrame();
  const { wf, cf, f, tl } = useTL();
  const ec = f(tl.endcard);
  const typeA = cf('typing'), typeB = wf('s0:cherchent', 'end');
  const nChars = Math.round(lerp(frame, typeA, typeB, 0, QUERY.length, (t) => t));
  const results = lerp(frame, cf('results'), cf('results') + 30, 0, 1);
  const focus = lerp(frame, cf('focus'), cf('focus') + 24, 0, 1, easeInOut);
  const tap = Math.max(0, lerp(frame, cf('tap'), cf('tap') + 5, 0, 1) - lerp(frame, cf('tap') + 6, cf('tap') + 14, 0, 1));
  const site = lerp(frame, cf('site'), cf('site') + 22, 0, 1, easeInOut);
  const ph = spr(frame, 4, { damping: 18, stiffness: 80 });
  const ringT = cf('ring');
  const zoomOut = lerp(frame, ringT - 10, ringT + 30, 0, 1, easeInOut);
  const phOut = lerp(frame, ec - 16, ec + 10, 0, 1, easeInOut);
  // poussée caméra pendant le doute, puis recul
  const push = lerp(frame, wf('s1.0'), wf('s1:trouvent') + 20, 0, 1, easeInOut) * (1 - lerp(frame, cf('focus'), cf('focus') + 30, 0, 1, easeInOut));
  const scroll = lerp(frame, cf('real') - 30, cf('real'), 0, 60, easeInOut) + lerp(frame, cf('hours') - 26, cf('hours') + 4, 0, 130, easeInOut) + lerp(frame, cf('call') - 26, cf('call') + 4, 0, 120, easeInOut);
  const scale = (0.94 + push * 0.08) * (1 - zoomOut * 0.18) * (1 - phOut * 0.2);
  const cam = { y: -frame * 0.25, s: 1 + push * 0.04 };
  const doubt = lerp(frame, wf('s1.0'), wf('s1.0') + 30, 0, 1) * (1 - focus);
  const ripple = (at: number, x: number, y: number) => {
    const p = lerp(frame, at, at + 26, 0, 1);
    if (frame < at || p >= 1) return null;
    return <div style={{ position: 'absolute', left: x - 60, top: y - 60, width: 120, height: 120, borderRadius: '50%', border: '3px solid #087BFF', transform: `scale(${0.3 + p})`, opacity: 1 - p, zIndex: 5 }} />;
  };
  return (
    <>
      <Background cam={cam} dim={doubt * 0.5} glow={lerp(frame, ringT, ringT + 30, 0, 0.8) * (1 - lerp(frame, ec, ec + 30, 0, 0.8))} />
      {/* titres courts au-dessus du téléphone */}
      <Kinetic top={262} size={64} letter={-1.5} out={wf('s1.0') - 6} words={[{ t: 'Vos', at: wf('s0.0') }, { t: 'futurs', at: wf('s0:futurs') }, { t: 'clients…', at: wf('s0:clients'), color: C.blue }]} />
      <Kinetic top={262} size={64} letter={-1.5} out={cf('focus') - 4} words={[{ t: 'vous', at: wf('s1:vous') }, { t: 'trouvent', at: wf('s1:trouvent') }, { t: '?', at: wf('s1:trouvent') + 8, color: C.blue }]} />
      <Kinetic top={262} size={60} letter={-1.5} out={cf('site') + 30} words={[{ t: 'On', at: wf('s2:on') }, { t: 'regarde', at: wf('s2:regarde') }, { t: 'en ligne.', at: wf('s2:en'), color: C.blue }]} />

      {frame < ec + 12 && (
        <Phone x={540} y={(1 - ph) * 1000 + 850 + zoomOut * 10} scale={scale} ry={-8 + ph * 4 + Math.sin(frame / 70) * 2 + zoomOut * 6} rx={5} opacity={clamp(ph * 2) * (1 - phOut)} blur={phOut * 12} sweepAt={cf('site') + 10}>
          <div style={{ position: 'absolute', inset: 0, opacity: 1 - site }}>
            <SearchScreen query={QUERY.slice(0, nChars)} caret={Math.floor(frame / 20) % 2 === 0 || nChars < QUERY.length} results={results} focus={focus} tap={tap} />
          </div>
          {frame >= cf('site') && (
            <div style={{ position: 'absolute', inset: 0, opacity: site, transform: `scale(${0.9 + 0.1 * site})` }}>
              <MenuiserieMobile scroll={scroll} highlight={{ gallery: inOut(frame, cf('real'), cf('hours') - 4, 12, 14), hours: inOut(frame, cf('hours'), cf('call') - 4, 12, 14), call: inOut(frame, cf('call'), ringT - 10, 12, 14) }} />
            </div>
          )}
          {ripple(cf('tap'), 195, 470)}
          {ripple(cf('clic') - 4, 195, 760)}
        </Phone>
      )}
      <DemoTag y={1268} opacity={inOut(frame, cf('site'), ec - 20, 20, 16) * (1 - zoomOut)} />

      {/* repères cochés autour du téléphone */}
      {[
        { t: 'Réalisations', icon: IImage, at: cf('real'), x: 108, y: 560, side: -1 },
        { t: 'Horaires', icon: IClock, at: cf('hours'), x: 650, y: 760, side: 1 },
        { t: 'Contact', icon: IPhone, at: cf('call'), x: 140, y: 960, side: -1 },
      ].map((c, i) => {
        if (frame < c.at - 2) return null;
        const p = spr(frame, c.at, { damping: 14, stiffness: 150 });
        const o = lerp(frame, ringT - 14 + i * 3, ringT + 6 + i * 3, 1, 0);
        const done = i < 2 ? 1 : lerp(frame, cf('clic'), cf('clic') + 10, 0, 1);
        return (
          <div key={i} style={{ position: 'absolute', left: c.x, top: c.y + Math.sin((frame + i * 50) / 40) * 7, height: 84, padding: '0 30px 0 18px', borderRadius: 44, display: 'flex', alignItems: 'center', gap: 14,
            background: 'linear-gradient(135deg, rgba(20,26,36,0.9), rgba(10,14,20,0.9))', border: '1.5px solid rgba(8,123,255,0.65)', boxShadow: '0 20px 50px rgba(0,0,0,0.55), 0 0 30px rgba(8,123,255,0.22)',
            opacity: clamp(p * 1.5) * o, transform: `translateX(${(1 - p) * 60 * c.side}px) scale(${0.85 + 0.15 * p})`, filter: `blur(${(1 - clamp(p * 1.5)) * 6}px)` }}>
            <div style={{ width: 50, height: 50, borderRadius: 25, background: done > 0.5 ? `linear-gradient(135deg, ${C.blue}, ${C.light})` : 'rgba(8,123,255,0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {done > 0.5 ? <ICheck size={28} color="#fff" stroke={3} /> : <c.icon size={26} color={C.light} />}
            </div>
            <span style={{ fontFamily: TITLE, fontWeight: 800, fontSize: 38, color: C.white }}>{c.t}</span>
          </div>
        );
      })}

      {/* facile à trouver : anneau tracé + titre */}
      <TraceLine d={RING} start={ringT} dur={42} tail={1} width={5} fadeOut={ec - 14} />
      <Kinetic top={262} size={74} letter={-2} out={ec - 14} words={[{ t: 'Facile', at: wf('s4:facile') }, { t: 'à trouver.', at: wf('s4:a'), color: C.blue }]} glow />
      <EndCard at={ec} />
    </>
  );
};

export const V2: React.FC<{ safe?: boolean; cover?: string }> = ({ safe, cover }) => (
  <Shell tl={tlData as unknown as Timeline} safe={safe} cover={cover}><Scene /></Shell>
);
