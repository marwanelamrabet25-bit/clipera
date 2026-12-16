import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import tlData from '../../data/timeline/w07.json';
import { Shell } from '../components/Shell';
import { Background } from '../components/Background';
import { Kinetic } from '../components/Kinetic';
import { TraceLine } from '../components/TraceLine';
import { EndCard } from '../components/EndCard';
import { DemoTag } from '../components/Devices';
import { WoodPanel } from '../components/Mockups';
import { glass, Ripple, Touch } from '../components/Kit2';
import { IImage, IPlay, IText, IPen, ICheck, ISend, IHeart } from '../components/Icons';
import { useTL, Timeline, useOnScreen } from '../lib/timeline';
import { spr, lerp, inOut, easeInOut, clamp } from '../lib/anim';
import { C, TEXT, TITLE } from '../theme';

const DAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
const CW = 96, CG = 8, LEFT = 540 - (7 * CW + 6 * CG) / 2, TOP = 630, CH = 540;

/** Vignettes des 3 publications (illustrées, fictives). */
const PostCard: React.FC<{ kind: 'photo' | 'reel' | 'text'; w: number }> = ({ kind, w }) => (
  <div style={{ width: w, height: w * 1.25, borderRadius: 14, overflow: 'hidden', position: 'relative', boxShadow: '0 14px 30px rgba(0,0,0,0.5)', border: `2px solid ${C.blue}` }}>
    {kind === 'photo' && <WoodPanel style={{ width: '100%', height: '100%' }} hue={28} light={48} angle={90} />}
    {kind === 'reel' && <div style={{ width: '100%', height: '100%', background: 'radial-gradient(circle at 50% 60%, #6b3c1f, #1a120e 75%)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><IPlay size={w * 0.36} color="#fff" stroke={2.2} /></div>}
    {kind === 'text' && <div style={{ width: '100%', height: '100%', background: '#1F2A24', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', fontFamily: TITLE, fontWeight: 800, fontSize: w * 0.18, color: '#E8C07A', lineHeight: 1.05 }}>Actu<br />de la<br />semaine</div>}
    <div style={{ position: 'absolute', left: 6, top: 6, width: w * 0.26, height: w * 0.26, borderRadius: '50%', background: 'rgba(5,6,8,0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      {kind === 'photo' ? <IImage size={w * 0.15} color="#fff" /> : kind === 'reel' ? <IPlay size={w * 0.15} color="#fff" /> : <IText size={w * 0.15} color="#fff" />}
    </div>
  </div>
);

const Scene: React.FC = () => {
  const frame = useCurrentFrame();
  const { wf, cf, f, tl } = useTL();
  const ec = f(tl.endcard);
  const card = spr(frame, 4, { damping: 18, stiffness: 80 });
  const posts = [{ d: 0, kind: 'photo' as const, at: cf('mon') }, { d: 2, kind: 'reel' as const, at: cf('wed') }, { d: 4, kind: 'text' as const, at: cf('fri') }];
  const live = lerp(frame, cf('live'), cf('live') + 50, 0, 1, easeInOut);
  const shrink = lerp(frame, cf('prep') - 14, cf('prep') + 14, 0, 1, easeInOut);
  const wave = `M ${LEFT} ${TOP + 330} C ${LEFT + 120} ${TOP + 250}, ${LEFT + 220} ${TOP + 410}, ${LEFT + 330} ${TOP + 330} S ${LEFT + 560} ${TOP + 250}, ${LEFT + 7 * CW + 6 * CG} ${TOP + 330}`;
  // statut de la publication : Préparé → Validé → Publié
  const st = [cf('prep'), cf('valid'), cf('pub')];
  const flow = spr(frame, cf('prep') - 4, { damping: 18, stiffness: 90 });
  const press = Math.max(0, lerp(frame, cf('valid') - 4, cf('valid') + 3, 0, 1) - lerp(frame, cf('valid') + 6, cf('valid') + 16, 0, 1));
  const validated = lerp(frame, cf('valid'), cf('valid') + 6, 0, 1);
  const published = lerp(frame, cf('pub'), cf('pub') + 12, 0, 1, easeInOut);
  const out = lerp(frame, ec - 18, ec, 0, 1, easeInOut);
  const busy = inOut(frame, cf('busy'), cf('prep') - 10, 12, 12);
  ['Préparé', 'Validé', 'Publié'].forEach((t, i) => useOnScreen(t, st[i], ec)); // eslint-disable-line react-hooks/rules-of-hooks
  return (
    <>
      <Background cam={{ y: -frame * 0.25 }} glow={live * 0.5 * (1 - shrink) + published * 0.6 * (1 - lerp(frame, ec, ec + 30, 0, 1))} />
      {/* la semaine */}
      <AbsoluteFill style={{ opacity: clamp(card * 1.5) * (1 - shrink), transform: `translateY(${(1 - card) * 200 + shrink * 60}px) scale(${1 - shrink * 0.12})`, transformOrigin: '540px 800px', filter: shrink > 0.01 ? `blur(${shrink * 10}px)` : undefined }}>
        <div style={{ position: 'absolute', left: LEFT - 24, top: TOP - 90, width: 7 * CW + 6 * CG + 48, height: CH + 114, borderRadius: 34, ...glass(0.45) }} />
        <div style={{ position: 'absolute', left: LEFT, top: TOP - 66, fontFamily: TITLE, fontWeight: 800, fontSize: 38, color: C.white, letterSpacing: -1 }}>Cette semaine</div>
        {DAYS.map((d, i) => {
          const post = posts.find((p) => p.d === i);
          const on = post ? inOut(frame, post.at - 4, post.at + 40, 8, 30) : 0;
          return (
            <div key={i} style={{ position: 'absolute', left: LEFT + i * (CW + CG), top: TOP, width: CW, height: CH, borderRadius: 18, background: `rgba(255,255,255,${0.035 + on * 0.05})`, border: `1.5px solid rgba(8,123,255,${0.18 + on * 0.6})` }}>
              <div style={{ textAlign: 'center', marginTop: 14, fontFamily: TEXT, fontWeight: 700, fontSize: 24, color: on > 0.3 ? C.light : C.grey }}>{d}</div>
            </div>
          );
        })}
        {posts.map((p, i) => {
          if (frame < p.at - 2) return null;
          const s = spr(frame, p.at, { damping: 12, stiffness: 140 });
          const beat = live > 0 ? Math.max(0, Math.sin((frame - cf('live') - i * 10) / 9)) * 0.06 * (1 - shrink) : 0;
          return (
            <div key={i} style={{ position: 'absolute', left: LEFT + p.d * (CW + CG) + 6, top: TOP + 70 + (1 - s) * -160, opacity: clamp(s * 2), transform: `scale(${0.9 + 0.1 * s + beat})` }}>
              <PostCard kind={p.kind} w={CW - 12} />
              <div style={{ position: 'absolute', left: -6, width: CW, top: (CW - 12) * 1.25 + 34, textAlign: 'center', fontFamily: TEXT, fontWeight: 700, fontSize: 21, color: C.light, opacity: clamp(s * 2) }}>{['09:00', '18:00', '12:00'][i]}</div>
              {frame >= cf('live') + i * 8 && <div style={{ position: 'absolute', left: (CW - 12) / 2 - 22, top: (CW - 12) * 1.25 - 22, width: 44, height: 44, borderRadius: 22, background: C.blue, border: '2px solid #fff', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${spr(frame, cf('live') + i * 8, { damping: 10, stiffness: 160 })})` }}><IHeart size={24} color="#fff" stroke={2.4} /></div>}
            </div>
          );
        })}
        <TraceLine d={wave} start={cf('live')} dur={50} tail={1} width={5} fadeOut={cf('prep') - 10} />
        {/* même débordé : la semaine continue toute seule */}
        <div style={{ position: 'absolute', left: LEFT, width: 7 * CW + 6 * CG, top: TOP + CH - 92, textAlign: 'center', fontFamily: TEXT, fontWeight: 600, fontSize: 28, color: C.light, opacity: busy }}>Publications programmées</div>
      </AbsoluteFill>
      {/* préparé · validé · publié */}
      {frame >= cf('prep') - 6 && (
        <AbsoluteFill style={{ opacity: clamp(flow * 1.5) * (1 - out), transform: `translateY(${(1 - flow) * 80}px)` }}>
          <div style={{ position: 'absolute', left: 540 - 330, top: 640, width: 660, height: 470, borderRadius: 34, ...glass(0.55) }}>
            <div style={{ position: 'absolute', left: 30, top: 30 }}><PostCard kind="photo" w={170} /></div>
            <div style={{ position: 'absolute', left: 236, top: 40, fontFamily: TITLE, fontWeight: 800, fontSize: 34, color: C.white, letterSpacing: -0.5 }}>Publication du lundi</div>
            <div style={{ position: 'absolute', left: 236, top: 92, width: 380 }}>
              {[100, 86, 64].map((w, k) => <div key={k} style={{ width: `${w}%`, height: 12, borderRadius: 6, background: 'rgba(247,249,252,0.16)', marginBottom: 12 }} />)}
            </div>
            {/* bouton Valider */}
            <div style={{ position: 'absolute', left: 236, top: 170, width: 380, height: 76, borderRadius: 40, background: validated > 0.5 ? 'linear-gradient(135deg, #1FA463, #33C27C)' : `linear-gradient(135deg, ${C.blue}, ${C.light})`, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, fontFamily: TITLE, fontWeight: 800, fontSize: 32, color: '#fff', transform: `scale(${1 - press * 0.05})`, boxShadow: '0 12px 30px rgba(8,123,255,0.35)' }}>
              {validated > 0.5 ? <><ICheck size={32} color="#fff" stroke={3} /> Validé</> : 'Valider'}
              <Ripple at={cf('valid')} x={190} y={38} r={70} color="#fff" />
            </div>
            <Touch x={236 + 250} y={170 + 46} o={inOut(frame, cf('valid') - 18, cf('valid') + 10, 10, 10)} press={press} />
            {/* étapes */}
            {[{ t: 'Préparé', I: IPen }, { t: 'Validé', I: ICheck }, { t: 'Publié', I: ISend }].map(({ t, I }, i) => {
              const on = lerp(frame, st[i] - 2, st[i] + 8, 0, 1);
              const cx = 130 + i * 200;
              return (
                <React.Fragment key={i}>
                  {i > 0 && <div style={{ position: 'absolute', left: cx - 144, top: 344, width: 88, height: 4, borderRadius: 2, background: 'rgba(247,249,252,0.15)' }}><div style={{ width: `${on * 100}%`, height: '100%', borderRadius: 2, background: C.light }} /></div>}
                  <div style={{ position: 'absolute', left: cx - 46, top: 300, width: 92, height: 92, borderRadius: 46, background: on > 0.5 ? `linear-gradient(135deg, ${C.blue}, ${C.light})` : 'rgba(8,123,255,0.14)', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${0.9 + 0.1 * on})`, boxShadow: on > 0.5 ? '0 0 30px rgba(8,123,255,0.6)' : undefined }}>
                    <I size={42} color={on > 0.5 ? '#fff' : C.light} stroke={2} />
                  </div>
                  <div style={{ position: 'absolute', left: cx - 95, top: 408, width: 190, textAlign: 'center', fontFamily: TITLE, fontWeight: 800, fontSize: 28, color: on > 0.5 ? C.white : C.grey }}>{t}</div>
                </React.Fragment>
              );
            })}
          </div>
          <DemoTag y={1160} opacity={0.9} />
        </AbsoluteFill>
      )}
      <Kinetic top={262} size={72} letter={-2} out={wf('s1.0') - 6} words={[{ t: 'Lundi,', at: wf('s0.0') }, { t: 'une photo.', at: wf('s0:une'), color: C.blue }]} />
      <Kinetic top={262} size={72} letter={-2} out={wf('s2.0') - 6} words={[{ t: 'Mercredi,', at: wf('s1.0') }, { t: 'un Reel.', at: wf('s1:un'), color: C.blue }]} />
      <Kinetic top={262} size={72} letter={-2} out={wf('s3.0') - 6} words={[{ t: 'Vendredi,', at: wf('s2.0') }, { t: 'une actu.', at: wf('s2:une'), color: C.blue }]} />
      <Kinetic top={262} size={66} letter={-1.8} out={cf('prep') - 10} words={[{ t: 'Toute', at: wf('s3:toute') }, { t: 'la semaine,', at: wf('s3:la'), color: C.blue }, { t: 'même débordé.', at: wf('s3:meme'), br: true }]} />
      <Kinetic top={262} size={64} letter={-1.6} out={ec - 14} glow words={[{ t: 'On prépare,', at: wf('s4:prepare') - 6 }, { t: 'vous validez,', at: wf('s4:vous'), br: true }, { t: 'on publie.', at: wf('s4:publie') - 4, color: C.blue, br: true }]} />
      <EndCard at={ec} />
    </>
  );
};

export const W07: React.FC<{ safe?: boolean; cover?: string }> = ({ safe, cover }) => (
  <Shell tl={tlData as unknown as Timeline} safe={safe} cover={cover}><Scene /></Shell>
);
