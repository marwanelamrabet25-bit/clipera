import React from 'react';
import { useCurrentFrame } from 'remotion';
import tlData from '../../data/timeline/w10.json';
import { Shell } from '../components/Shell';
import { Background } from '../components/Background';
import { Kinetic } from '../components/Kinetic';
import { Phone, DemoTag } from '../components/Devices';
import { BistrotProfile } from '../components/Mockups';
import { EndCard } from '../components/EndCard';
import { Pill } from '../components/Kit2';
import { IChef, IClock, IPhone, IMobile, IUsers } from '../components/Icons';
import { useTL, Timeline } from '../lib/timeline';
import { spr, lerp, inOut, easeInOut, clamp } from '../lib/anim';
import { C, TEXT, TITLE } from '../theme';

const B = { bg: '#F6F1EA', dark: '#2A2320', gold: '#F0B46A', slate: '#1F2A24', chalk: '#E8E4DA', wood: '#6B4A2F', red: '#B4552F' };

/* ---------- les 3 informations, dessinées dans les unités de l'écran du téléphone ---------- */
const Slate: React.FC = () => (
  <div style={{ width: 350, height: 150, borderRadius: 14, background: B.wood, padding: 7, boxSizing: 'border-box', boxShadow: '0 8px 20px rgba(0,0,0,0.3)' }}>
    <div style={{ width: '100%', height: '100%', borderRadius: 9, background: `radial-gradient(circle at 30% 30%, #2A3830, ${B.slate})`, position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 18, top: 14, fontFamily: TITLE, fontWeight: 800, fontSize: 24, color: B.gold, letterSpacing: -0.5 }}>Plat du jour</div>
      <div style={{ position: 'absolute', left: 18, top: 50, fontFamily: 'cursive', fontSize: 21, color: B.chalk, lineHeight: 1.25 }}>Blanquette<br />à l'ancienne</div>
      <div style={{ position: 'absolute', left: 18, bottom: 14, width: 120, height: 3, borderRadius: 2, background: 'rgba(232,228,218,0.35)' }} />
      {/* assiette */}
      <div style={{ position: 'absolute', right: 16, top: 22, width: 104, height: 104, borderRadius: '50%', background: '#FBF7F0', boxShadow: '0 6px 14px rgba(0,0,0,0.4)' }}>
        <div style={{ position: 'absolute', left: 22, top: 22, width: 60, height: 60, borderRadius: '50%', background: 'radial-gradient(circle at 40% 40%, #F3DDB0, #C8955A 70%)' }} />
        <div style={{ position: 'absolute', left: 40, top: 34, width: 14, height: 8, borderRadius: 4, background: '#5E8A4E', transform: 'rotate(-30deg)' }} />
      </div>
    </div>
  </div>
);
const Hours: React.FC = () => (
  <div style={{ width: 350, height: 80, borderRadius: 14, background: '#FFFFFF', display: 'flex', alignItems: 'center', gap: 14, padding: '0 18px', boxSizing: 'border-box', boxShadow: '0 6px 16px rgba(42,35,32,0.12)', fontFamily: TEXT, color: B.dark }}>
    <div style={{ width: 46, height: 46, borderRadius: 23, background: '#F3E6D6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><IClock size={24} color={B.red} stroke={2.2} /></div>
    <div>
      <div style={{ fontFamily: TITLE, fontWeight: 800, fontSize: 19 }}>Horaires</div>
      <div style={{ fontSize: 14, opacity: 0.7, marginTop: 3 }}>Du mardi au samedi · midi et soir</div>
    </div>
  </div>
);
const Reserve: React.FC = () => (
  <div style={{ width: 300, height: 56, borderRadius: 28, background: `linear-gradient(135deg, ${C.blue}, ${C.light})`, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, fontFamily: TITLE, fontWeight: 800, fontSize: 18, color: '#fff', boxShadow: '0 10px 24px rgba(8,123,255,0.35)' }}>
    <IPhone size={20} color="#fff" stroke={2.4} /> Appeler pour réserver
  </div>
);
const SLOTS = [{ C: Slate, sx: 20, sy: 300, w: 350 }, { C: Hours, sx: 20, sy: 470, w: 350 }, { C: Reserve, sx: 45, sy: 762, w: 300 }];

/** Site mobile fictif « Le Bistrot Exemple » ; les 3 blocs apparaissent quand `filled` = 1. */
const BistrotSite: React.FC<{ filled: number }> = ({ filled }) => (
  <div style={{ width: 390, height: 844, background: B.bg, position: 'relative', overflow: 'hidden', fontFamily: TEXT, color: B.dark }}>
    <div style={{ position: 'absolute', left: 20, right: 20, top: 58, height: 52, display: 'flex', alignItems: 'center', gap: 10 }}>
      <div style={{ width: 38, height: 38, borderRadius: 19, background: B.dark, color: B.gold, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: TITLE, fontWeight: 800, fontSize: 14 }}>BE</div>
      <div style={{ fontFamily: TITLE, fontWeight: 800, fontSize: 18 }}>Le Bistrot Exemple</div>
      <div style={{ flex: 1 }} />
      {[0, 1, 2].map((k) => <div key={k} style={{ position: 'absolute', right: 0, top: 18 + k * 7, width: 22, height: 3, borderRadius: 2, background: B.dark }} />)}
    </div>
    {/* bandeau */}
    <div style={{ position: 'absolute', left: 20, right: 20, top: 120, height: 165, borderRadius: 18, overflow: 'hidden', background: 'radial-gradient(circle at 70% 50%, #4A3328, #1E1512 75%)' }}>
      <div style={{ position: 'absolute', right: 26, top: 22, width: 120, height: 120, borderRadius: '50%', background: '#FBF7F0', boxShadow: '0 10px 24px rgba(0,0,0,0.5)' }}>
        <div style={{ position: 'absolute', left: 26, top: 26, width: 68, height: 68, borderRadius: '50%', background: 'radial-gradient(circle at 40% 40%, #E7B77A, #9C5A2C 75%)' }} />
      </div>
      <div style={{ position: 'absolute', left: 20, top: 46, fontFamily: TITLE, fontWeight: 800, fontSize: 28, lineHeight: 1.05, color: '#FBF7F0' }}>Cuisine<br />maison</div>
      <div style={{ position: 'absolute', left: 20, top: 120, width: 70, height: 4, borderRadius: 2, background: B.gold }} />
    </div>
    {SLOTS.map(({ C: Comp, sx, sy }, i) => (
      <div key={i} style={{ position: 'absolute', left: sx, top: sy, opacity: filled }}><Comp /></div>
    ))}
    {/* emplacements vides avant l'arrivée des blocs */}
    {filled < 1 && SLOTS.map(({ sx, sy, w }, i) => (
      <div key={`e${i}`} style={{ position: 'absolute', left: sx, top: sy, width: w, height: [150, 80, 56][i], borderRadius: i === 2 ? 28 : 14, border: `2px dashed rgba(42,35,32,0.22)`, boxSizing: 'border-box', opacity: 1 - filled }} />
    ))}
    <div style={{ position: 'absolute', left: 20, top: 572, fontFamily: TITLE, fontWeight: 800, fontSize: 18 }}>La carte</div>
    {[0, 1, 2].map((k) => (
      <div key={k} style={{ position: 'absolute', left: 20, right: 20, top: 606 + k * 44, height: 34, display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{ width: 8, height: 8, borderRadius: 4, background: B.red }} />
        <div style={{ width: [180, 150, 200][k], height: 10, borderRadius: 5, background: 'rgba(42,35,32,0.16)' }} />
      </div>
    ))}
  </div>
);

// grande taille (première partie) : mêmes blocs à l'échelle K
const K = 1.9;
const BIG = [{ x: 540 - 175 * K, y: 530 }, { x: 540 - 175 * K, y: 850 }, { x: 540 - 150 * K, y: 1040 }];

const Scene: React.FC = () => {
  const frame = useCurrentFrame();
  const { wf, cf, f, tl } = useTL();
  const ec = f(tl.endcard);
  const cues = [cf('plat'), cf('heures'), cf('resa')];
  const fly = lerp(frame, cf('site') - 8, cf('site') + 26, 0, 1, easeInOut);
  const siteIn = lerp(frame, cf('site') - 12, cf('site') + 14, 0, 1);
  const pair = lerp(frame, cf('social') - 26, cf('social') + 6, 0, 1, easeInOut);
  const soc = spr(frame, cf('social') - 10, { damping: 17, stiffness: 90 });
  const out = lerp(frame, ec - 16, ec + 8, 0, 1, easeInOut);
  // téléphone du site : seul et centré, puis à gauche quand les réseaux arrivent
  const PS = 0.8 - 0.1 * pair, PX = 540 - 175 * pair, PY = 960;
  const X0 = 540 - 215 * 0.8 + 20 * 0.8, Y0 = PY - 442 * 0.8 + 20 * 0.8; // repère de l'écran à l'atterrissage
  const filled = lerp(frame, cf('site') + 22, cf('site') + 27, 0, 1);
  return (
    <>
      <Background cam={{ y: -frame * 0.25 }} glow={0.35 * siteIn * (1 - lerp(frame, ec, ec + 30, 0, 1))} />
      {/* les deux écrans */}
      {frame >= cf('site') - 14 && frame < ec + 10 && (
        <Phone x={PX} y={PY} scale={PS * (1 - out * 0.1)} opacity={siteIn * (1 - out)} blur={(1 - siteIn) * 10 + out * 10} ry={pair * 6} sweepAt={cf('site') + 30}>
          <BistrotSite filled={filled} />
        </Phone>
      )}
      {frame >= cf('social') - 12 && frame < ec + 10 && (
        <Phone x={715 + (1 - soc) * 360} y={PY} scale={0.7 * (1 - out * 0.1)} opacity={clamp(soc * 2) * (1 - out)} blur={out * 10} ry={-6} rz={(1 - soc) * 6}>
          <BistrotProfile reveal={(i) => lerp(frame, cf('social') + 4 + i * 3, cf('social') + 18 + i * 3, 0, 1)} />
        </Phone>
      )}
      {/* les 3 blocs : grands, puis ils rejoignent le site */}
      {frame < cf('site') + 28 && SLOTS.map(({ C: Comp, sx, sy }, i) => {
        if (frame < cues[i] - 4) return null;
        const p = spr(frame, cues[i] - 4, { damping: 14, stiffness: 130 });
        const e = clamp(fly * 1.1 - i * 0.05);
        const tx = X0 + sx * 0.8, ty = Y0 + sy * 0.8;
        const x = BIG[i].x + (tx - BIG[i].x) * e, y = BIG[i].y + (1 - p) * 120 + (ty - BIG[i].y) * e;
        const s = K + (0.8 - K) * e;
        return (
          <div key={i} style={{ position: 'absolute', left: x, top: y, transform: `scale(${s * (0.92 + 0.08 * p)})`, transformOrigin: '0 0', opacity: clamp(p * 2) * (1 - lerp(frame, cf('site') + 24, cf('site') + 28, 0, 1)), filter: `blur(${(1 - clamp(p * 1.5)) * 6}px)` }}>
            <Comp />
          </div>
        );
      })}
      <Pill cx={365} y={1290} at={cf('social') + 8} out={ec - 14} icon={IMobile} label="Votre site" size={30} />
      <Pill cx={715} y={1290} at={cf('social') + 16} out={ec - 14} icon={IUsers} label="Vos réseaux" size={30} />
      <DemoTag y={1430} opacity={inOut(frame, cf('site'), ec - 16, 20, 14)} />
      <Kinetic top={262} size={84} letter={-2.6} out={wf('s1.0') - 14} words={[{ t: 'Restaurateurs', at: wf('s0.0'), color: C.blue }]} />
      {frame >= cf('chef') && frame < wf('s1.0') && (
        <div style={{ position: 'absolute', left: 540 - 46, top: 384, width: 92, height: 92, borderRadius: 46, background: 'rgba(8,123,255,0.18)', border: `1.5px solid ${C.blue}`, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: clamp(spr(frame, cf('chef') + 10) * 2) * (1 - lerp(frame, wf('s1.0') - 16, wf('s1.0'), 0, 1)) }}>
          <IChef size={52} color={C.light} stroke={2} />
        </div>
      )}
      <Kinetic top={262} size={64} letter={-1.8} out={wf('s1:sur') - 8} words={[{ t: 'Vos clients', at: wf('s1.0') }, { t: 'trouvent tout', at: wf('s1:trouvent'), br: true }, { t: 'en un instant.', at: wf('s1:en') - 4, color: C.blue, br: true }]} />
      <Kinetic top={262} size={64} letter={-1.8} out={ec - 14} glow words={[{ t: 'Sur votre site,', at: wf('s1:sur') - 4 }, { t: 'comme sur', at: wf('s1:comme') - 4, br: true }, { t: 'vos réseaux.', at: wf('s1.12') - 6, color: C.blue }]} />
      <EndCard at={ec} />
    </>
  );
};

export const W10: React.FC<{ safe?: boolean; cover?: string }> = ({ safe, cover }) => (
  <Shell tl={tlData as unknown as Timeline} safe={safe} cover={cover}><Scene /></Shell>
);
