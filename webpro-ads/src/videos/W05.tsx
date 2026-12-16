import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import tlData from '../../data/timeline/w05.json';
import { Shell } from '../components/Shell';
import { Background } from '../components/Background';
import { Kinetic } from '../components/Kinetic';
import { TraceLine } from '../components/TraceLine';
import { EndCard } from '../components/EndCard';
import { glass } from '../components/Kit2';
import { ILaptop, ICheck, IMsg, IImage, IText } from '../components/Icons';
import { useTL, Timeline, useOnScreen } from '../lib/timeline';
import { spr, lerp, inOut, easeInOut, clamp } from '../lib/anim';
import { C, TEXT, TITLE } from '../theme';

const HOUSE = 'M 290 840 L 540 610 L 790 840 L 790 1190 L 290 1190 Z';
const X = 262, YS = [520, 770, 1020, 1270];
const STEPS = [
  { icon: IMsg, title: 'Un échange', sub: 'Par téléphone ou e-mail' },
  { icon: IImage, title: 'Vos photos', sub: 'Vous les envoyez' },
  { icon: IText, title: 'Vos textes', sub: 'On les met en forme' },
  { icon: ILaptop, title: 'Mise en ligne', sub: 'Votre site est publié' },
];

const Scene: React.FC = () => {
  const frame = useCurrentFrame();
  const { wf, cf, f, tl } = useTL();
  const ec = f(tl.endcard);
  const houseOut = lerp(frame, cf('step1') - 14, cf('step1') + 12, 0, 1, easeInOut);
  const lap = spr(frame, wf('s0:site') - 4, { damping: 15, stiffness: 120 });
  const ok = spr(frame, cf('possible'), { damping: 11, stiffness: 160 });
  const okPulse = (Math.max(0, frame - cf('possible') - 10) % 50) / 50;
  const at = ['step1', 'step2', 'step3', 'step4'].map(cf);
  const stepsOut = lerp(frame, ec - 18, ec, 0, 1, easeInOut);
  const glow = inOut(frame, cf('possible'), cf('step1'), 10, 20) * 0.7 + lerp(frame, cf('etape'), cf('etape') + 30, 0, 0.6) * (1 - lerp(frame, ec, ec + 30, 0, 1));
  STEPS.forEach((s, i) => useOnScreen(s.title, at[i], ec)); // eslint-disable-line react-hooks/rules-of-hooks
  return (
    <>
      <Background cam={{ y: -frame * 0.25 }} glow={glow} />
      {/* la maison : sans bouger de chez vous */}
      {houseOut < 1 && (
        <AbsoluteFill style={{ opacity: 1 - houseOut, transform: `scale(${1 - houseOut * 0.15}) translateY(${-houseOut * 60}px)`, filter: houseOut > 0.01 ? `blur(${houseOut * 10}px)` : undefined }}>
          <TraceLine d={HOUSE} start={8} dur={56} tail={1} width={7} />
          <div style={{ position: 'absolute', left: 540 - 150, top: 900 - 95, width: 300, height: 200, borderRadius: 36, ...glass(0.8), display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: clamp(lap * 1.5), transform: `scale(${0.7 + 0.3 * lap})` }}>
            <ILaptop size={140} color={C.light} stroke={1.5} />
          </div>
          {frame >= cf('possible') - 2 && (
            <div style={{ position: 'absolute', left: 760 - 62, top: 640 - 62, width: 124, height: 124 }}>
              {ok > 0.6 && <div style={{ position: 'absolute', inset: -20, borderRadius: '50%', border: `3px solid ${C.light}`, transform: `scale(${0.5 + okPulse})`, opacity: (1 - okPulse) * 0.7 }} />}
              <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: `linear-gradient(135deg, ${C.blue}, ${C.light})`, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${ok})`, boxShadow: '0 0 50px rgba(8,123,255,0.7)' }}>
                <ICheck size={70} color="#fff" stroke={3} />
              </div>
            </div>
          )}
        </AbsoluteFill>
      )}
      {/* les étapes */}
      <AbsoluteFill style={{ opacity: 1 - stepsOut, filter: stepsOut > 0.01 ? `blur(${stepsOut * 8}px)` : undefined }}>
        {[0, 1, 2].map((i) => (
          <TraceLine key={i} d={`M ${X} ${YS[i] + 58} L ${X} ${YS[i + 1] - 58}`} start={at[i] + 6} dur={Math.max(12, at[i + 1] - at[i] - 8)} tail={1} width={5} />
        ))}
        {STEPS.map((s, i) => {
          if (frame < at[i] - 2) return null;
          const p = spr(frame, at[i], { damping: 13, stiffness: 150 });
          const tp = spr(frame, at[i] + 5, { damping: 16, stiffness: 130 });
          const done = lerp(frame, cf('etape') + i * 9, cf('etape') + i * 9 + 8, 0, 1);
          const I = s.icon;
          return (
            <React.Fragment key={i}>
              <div style={{ position: 'absolute', left: X - 58, top: YS[i] - 58, width: 116, height: 116, borderRadius: 58, transform: `scale(${p})`,
                background: done > 0.5 ? `linear-gradient(135deg, ${C.blue}, ${C.light})` : 'rgba(12,16,24,0.95)', border: `3px solid ${C.blue}`, boxShadow: `0 0 ${30 + done * 30}px rgba(8,123,255,${0.35 + done * 0.35})`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {done > 0.5 ? <ICheck size={56} color="#fff" stroke={3} /> : <I size={52} color={C.light} stroke={1.8} />}
              </div>
              <div style={{ position: 'absolute', left: X + 96, top: YS[i] - 58, opacity: clamp(tp * 1.4), transform: `translateX(${(1 - tp) * 40}px)`, filter: `blur(${(1 - clamp(tp * 1.4)) * 6}px)` }}>
                <div style={{ fontFamily: TEXT, fontWeight: 600, fontSize: 24, letterSpacing: 4, textTransform: 'uppercase', color: C.light }}>Étape {i + 1}</div>
                <div style={{ fontFamily: TITLE, fontWeight: 800, fontSize: 54, letterSpacing: -1.5, color: C.white, lineHeight: 1.1 }}>{s.title}</div>
                <div style={{ fontFamily: TEXT, fontWeight: 500, fontSize: 26, color: C.grey, marginTop: 2 }}>{s.sub}</div>
              </div>
            </React.Fragment>
          );
        })}
      </AbsoluteFill>
      <Kinetic top={262} size={70} letter={-2} out={wf('s1.0') - 6} words={[{ t: 'Sans bouger', at: wf('s0:sans') }, { t: 'de chez vous ?', at: wf('s0:de'), color: C.blue, br: true }]} />
      <Kinetic top={262} size={76} letter={-2} out={cf('step1') - 10} glow words={[{ t: "C'est", at: wf("s1:c'est") }, { t: 'possible.', at: wf('s1:possible'), color: C.blue }]} />
      <Kinetic top={262} size={66} letter={-1.8} out={wf('s3.0') - 6} words={[{ t: "On s'occupe", at: wf('s2:on') }, { t: 'du reste.', at: wf('s2:du'), color: C.blue }]} />
      <Kinetic top={262} size={66} letter={-1.8} out={ec - 14} glow words={[{ t: 'À distance,', at: wf('s3:a') }, { t: 'étape par étape.', at: wf('s3:etape'), color: C.blue, br: true }]} />
      <EndCard at={ec} />
    </>
  );
};

export const W05: React.FC<{ safe?: boolean; cover?: string }> = ({ safe, cover }) => (
  <Shell tl={tlData as unknown as Timeline} safe={safe} cover={cover}><Scene /></Shell>
);
