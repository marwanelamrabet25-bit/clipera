import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import tlData from '../../data/timeline/v4.json';
import { Shell } from '../components/Shell';
import { Background } from '../components/Background';
import { Kinetic } from '../components/Kinetic';
import { TraceLine } from '../components/TraceLine';
import { Phone, DemoTag } from '../components/Devices';
import { PostEditor, Calendar, ReelScreen, VisualGrid } from '../components/Social';
import { EndCard } from '../components/EndCard';
import { IPlane, IScissors, IChef, IWrench, IBread, IShop } from '../components/Icons';
import { useTL, Timeline } from '../lib/timeline';
import { useOnScreen } from '../lib/timeline';
import { spr, lerp, inOut, easeInOut, clamp } from '../lib/anim';
import { C, TITLE } from '../theme';

const Digits: React.FC<{ text: string; y: number; o: number }> = ({ text, y, o }) => (
  <div style={{ position: 'absolute', left: 150, width: 780, top: 268 + y, textAlign: 'center', fontFamily: TITLE, fontWeight: 800, fontSize: 176, letterSpacing: -6, color: '#C9D2E0', opacity: o, fontVariantNumeric: 'tabular-nums' }}>{text}</div>
);

const Scene: React.FC = () => {
  const frame = useCurrentFrame();
  const { wf, cf, f, tl } = useTL();
  const ec = f(tl.endcard);
  const sw = cf('switch'), drop = cf('musicDrop');
  const tint = 1 - lerp(frame, drop - 6, drop + 16, 0, 1, easeInOut);
  const burst = Math.max(0, lerp(frame, drop - 4, drop + 6, 0, 1) - lerp(frame, drop + 10, drop + 60, 0, 1));
  const flip = lerp(frame, cf('flip'), cf('flip') + 16, 0, 1, easeInOut);
  const fall = lerp(frame, cf('musicStop') - 8, cf('musicStop') + 40, 0, 1, (t) => t * t);
  const ph = spr(frame, 6, { damping: 20, stiffness: 70 });
  const phOut = lerp(frame, cf('musicStop') - 4, cf('musicStop') + 26, 0, 1, easeInOut);
  const clockOut = lerp(frame, wf('s1.0') - 20, wf('s1.0') + 6, 0, 1, easeInOut);
  const cal = spr(frame, cf('calendar') - 6, { damping: 18, stiffness: 90 });
  const calBack = lerp(frame, cf('visuals') - 6, cf('visuals') + 24, 0, 1, easeInOut);
  const gridBack = lerp(frame, cf('reels') - 6, cf('reels') + 24, 0, 1, easeInOut);
  const reel = spr(frame, cf('reels') - 4, { damping: 18, stiffness: 90 });
  const reelOut = lerp(frame, cf('metier') - 10, cf('metier') + 18, 0, 1, easeInOut);
  const q = (id: string) => inOut(frame, cf(id) - 2, cf('musicStop') - 10, 12, 10);
  const questions = [
    { t: 'Une photo ?', id: 'photo', x: 90, y: 640, rot: -4, side: -1 },
    { t: 'Un texte ?', id: 'texte', x: 560, y: 820, rot: 3, side: 1 },
    { t: 'Des hashtags ?', id: 'tags', x: 110, y: 1010, rot: -2, side: -1 },
  ];
  const jobs = [IPlane, IScissors, IChef, IWrench, IBread, IShop];
  // les cartes-questions sont déjà écrites à l'écran : pas de sous-titre en double
  useOnScreen(questions[0].t, cf('photo') - 2, cf('musicStop'));
  useOnScreen(questions[1].t, cf('texte') - 2, cf('musicStop'));
  useOnScreen(questions[2].t, cf('tags') - 2, cf('musicStop'));
  return (
    <>
      <Background tint={tint} dim={tint * 0.45} glow={burst * 1.2 + (1 - tint) * 0.15} cam={{ y: -frame * 0.25, s: 1 + burst * 0.03 }} />
      <AbsoluteFill style={{ filter: tint > 0.01 ? `saturate(${1 - tint * 0.75})` : undefined }}>
        {frame < wf('s1.0') + 10 && (<>
          <Digits text="20:59" y={-flip * 60} o={(1 - flip) * (1 - clockOut) * clamp(frame / 20)} />
          <Digits text="21:00" y={(1 - flip) * 60} o={flip * (1 - clockOut)} />
        </>)}
        {frame < cf('musicStop') + 30 && (
          <Phone x={540} y={(1 - ph) * 900 + 900 + phOut * 120} scale={0.8 + lerp(frame, wf('s1.0') - 20, wf('s1.0') + 20, 0, 0.06, easeInOut)} ry={-6 + Math.sin(frame / 90) * 2} rx={6} rz={phOut * 6} opacity={clamp(ph * 2) * (1 - phOut)} blur={phOut * 10}>
            <PostEditor caret={Math.floor(frame / 32) % 2 === 0} time={flip > 0.5 ? '21:00' : '20:59'} hl={{ photo: q('photo'), text: q('texte'), tags: q('tags') }} />
          </Phone>
        )}
        {questions.map((c, i) => {
          if (frame < cf(c.id) - 2) return null;
          const p = spr(frame, cf(c.id), { damping: 13, stiffness: 140 });
          const fy = fall * (700 + i * 160), fr = fall * (c.side * 25);
          return (
            <div key={i} style={{ position: 'absolute', left: c.x, top: c.y + fy, padding: '20px 34px', borderRadius: 26, background: 'rgba(30,34,42,0.92)', border: '1.5px solid rgba(201,210,224,0.35)', boxShadow: '0 24px 50px rgba(0,0,0,0.6)',
              fontFamily: TITLE, fontWeight: 800, fontSize: 52, color: '#E3E8F0', transform: `rotate(${c.rot + fr}deg) scale(${0.8 + 0.2 * p}) translateX(${(1 - p) * 50 * c.side}px)`, opacity: clamp(p * 1.6) * (1 - fall) }}>{c.t}</div>
          );
        })}
      </AbsoluteFill>

      <Kinetic top={640} size={104} letter={-3} lineHeight={1.02} out={cf('calendar') - 26} words={[
        { t: 'Et si on', at: wf('s2.0') }, { t: "s'en", at: wf("s2:s'en"), br: true }, { t: 'occupait ?', at: wf('s2:occupait'), color: C.blue, br: true },
      ]} glow />
      <TraceLine d="M -80 1500 C 260 1340, 520 880, 1160 420" start={sw} dur={Math.max(20, drop - sw)} tail={0.6} width={7} fadeOut={drop + 16} />
      <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 45%, rgba(8,123,255,${burst * 0.35}), rgba(8,123,255,0) 60%)`, pointerEvents: 'none' }} />

      {frame >= cf('calendar') - 8 && frame < cf('reels') + 30 && (
        <div style={{ position: 'absolute', left: 150, top: 400 + (1 - cal) * 900 - calBack * 120, transform: `scale(${1 - calBack * 0.15})`, opacity: clamp(cal * 2) * (1 - calBack * 0.82) * (1 - gridBack), filter: `blur(${calBack * 6}px)` }}>
          <Calendar fill={(i) => clamp((frame - cf('calendar') - 10 - i * 9) / 14)} />
        </div>
      )}
      {frame >= cf('visuals') - 4 && frame < cf('metier') && (
        <div style={{ position: 'absolute', left: 540 - 359, top: 400 - gridBack * 60, transform: `scale(${1 - gridBack * 0.12})`, opacity: 1 - gridBack * 0.8, filter: `blur(${gridBack * 6}px)` }}>
          <VisualGrid reveal={(i) => clamp((frame - cf('visuals') - i * 4) / 16)} />
        </div>
      )}
      {frame >= cf('reels') - 6 && frame < cf('metier') + 24 && (
        <Phone x={540} y={(1 - reel) * 1000 + 820} scale={0.86 * (1 - reelOut * 0.2)} ry={-8 + Math.sin(frame / 60) * 3} rx={4} opacity={clamp(reel * 2) * (1 - reelOut)} blur={reelOut * 12} sweepAt={cf('reels') + 10}>
          <ReelScreen t={(frame - cf('reels')) / 60} />
        </Phone>
      )}
      <DemoTag y={1250} opacity={inOut(frame, cf('calendar'), cf('metier') - 10, 16, 12)} />

      <Kinetic top={470} size={110} letter={-3} lineHeight={1.0} out={ec - 14} words={[
        { t: 'Vous,', at: wf('s4.0'), color: C.blue }, { t: 'faites', at: wf('s4:faites'), br: true }, { t: 'votre', at: wf('s4:votre') }, { t: 'métier.', at: wf('s4:metier'), br: true },
      ]} glow />
      {frame >= cf('jobs') - 4 && frame < ec + 10 && jobs.map((J, i) => {
        const p = spr(frame, cf('jobs') + i * 4, { damping: 14, stiffness: 140 });
        const o = lerp(frame, ec - 14, ec + 4, 1, 0);
        return (
          <div key={i} style={{ position: 'absolute', left: 150 + i * 132, top: 960 + Math.sin((frame + i * 25) / 30) * 8, width: 108, height: 108, borderRadius: 30, background: 'rgba(8,123,255,0.10)', border: '1.5px solid rgba(8,123,255,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: clamp(p * 1.5) * o, transform: `scale(${0.7 + 0.3 * p}) translateY(${(1 - p) * 40}px)` }}>
            <J size={56} color={C.light} stroke={1.8} />
          </div>
        );
      })}
      <EndCard at={ec} />
    </>
  );
};

export const V4: React.FC<{ safe?: boolean; cover?: string }> = ({ safe, cover }) => (
  <Shell tl={tlData as unknown as Timeline} safe={safe} cover={cover}><Scene /></Shell>
);
