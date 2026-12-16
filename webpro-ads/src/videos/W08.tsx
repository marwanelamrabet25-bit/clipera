import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import tlData from '../../data/timeline/w08.json';
import { Shell } from '../components/Shell';
import { Background } from '../components/Background';
import { Kinetic } from '../components/Kinetic';
import { Phone, DemoTag } from '../components/Devices';
import { WoodPanel } from '../components/Mockups';
import { EndCard } from '../components/EndCard';
import { glass, Pill } from '../components/Kit2';
import { IFilm, IMusic, IText, IBulb, ISend, IHeart, IShare, IMsg } from '../components/Icons';
import { useTL, Timeline } from '../lib/timeline';
import { spr, lerp, inOut, easeInOut, clamp, rnd } from '../lib/anim';
import { C, TEXT, TITLE } from '../theme';

// 4 plans du Reel (illustrations bois, fictives)
const SHOTS: [number, number, number][] = [[26, 44, 90], [32, 58, 0], [20, 34, 45], [30, 50, 30]];

/** Contenu du Reel : plan illustré + titre incrusté. */
const ReelContent: React.FC<{ w: number; h: number; shot: number; t: number; title: number; ui?: boolean }> = ({ w, h, shot, t, title, ui }) => {
  const [hu, li, an] = SHOTS[((shot % SHOTS.length) + SHOTS.length) % SHOTS.length];
  const z = 1.08 + (t % 1) * 0.1;
  return (
    <div style={{ width: w, height: h, position: 'relative', overflow: 'hidden', background: '#120D0A' }}>
      <WoodPanel style={{ position: 'absolute', inset: 0, transform: `scale(${z}) translateX(${((t % 1) - 0.5) * 3}%)` }} hue={hu} light={li} angle={an} />
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(0,0,0,0.25) 0%, rgba(0,0,0,0) 35%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.65) 100%)' }} />
      {/* titre incrusté */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: h * 0.6, textAlign: 'center', opacity: title, transform: `translateY(${(1 - title) * 20}px) scale(${0.9 + 0.1 * title})` }}>
        <span style={{ display: 'inline-block', background: C.white, color: '#1A120C', fontFamily: TITLE, fontWeight: 800, fontSize: w * 0.085, padding: `${w * 0.02}px ${w * 0.05}px`, borderRadius: w * 0.02 }}>Sur mesure</span>
      </div>
      {ui && (
        <>
          <div style={{ position: 'absolute', right: w * 0.04, top: h * 0.5, display: 'flex', flexDirection: 'column', gap: w * 0.07, alignItems: 'center' }}>
            <IHeart size={w * 0.085} color="#fff" stroke={2.2} /><IMsg size={w * 0.085} color="#fff" stroke={2.2} /><IShare size={w * 0.085} color="#fff" stroke={2.2} />
          </div>
          <div style={{ position: 'absolute', left: w * 0.05, bottom: h * 0.06, display: 'flex', alignItems: 'center', gap: w * 0.03, fontFamily: TEXT, fontWeight: 700, fontSize: w * 0.045, color: '#fff' }}>
            <div style={{ width: w * 0.09, height: w * 0.09, borderRadius: '50%', background: '#231A13', color: '#E9C9A0', fontSize: w * 0.035, fontFamily: TITLE, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>ME</div>
            Menuiserie Exemple
          </div>
        </>
      )}
    </div>
  );
};

// cadre 9:16 du Reel
const Frame916: React.FC<{ x: number; y: number; w: number; children: React.ReactNode; opacity?: number; glow?: number; style?: React.CSSProperties }> = ({ x, y, w, children, opacity = 1, glow = 0, style }) => {
  const h = (w * 16) / 9;
  return (
    <div style={{ position: 'absolute', left: x - w / 2, top: y - h / 2, width: w, height: h, borderRadius: w * 0.07, overflow: 'hidden', opacity, border: '2px solid rgba(247,249,252,0.18)', boxShadow: `0 40px 90px rgba(0,0,0,0.6), 0 0 ${50 * glow}px rgba(8,123,255,${0.5 * glow})`, ...style }}>
      {children}
    </div>
  );
};

const PX = 160, PW = 760, TX = 110, TW = 610; // panneau des pistes, piste (repère du panneau)

const Scene: React.FC = () => {
  const frame = useCurrentFrame();
  const { wf, cf, f, tl } = useTL();
  const ec = f(tl.endcard);
  const intro = spr(frame, 4, { damping: 18, stiffness: 80 });
  const ed = lerp(frame, cf('editor') - 10, cf('editor') + 26, 0, 1, easeInOut);
  const panel = spr(frame, cf('editor') + 4, { damping: 18, stiffness: 90 });
  const pub = lerp(frame, cf('publie') - 6, cf('publie') + 22, 0, 1, easeInOut);
  const phone = spr(frame, cf('publie'), { damping: 17, stiffness: 85 });
  const out = lerp(frame, ec - 16, ec + 8, 0, 1, easeInOut);
  // 1. le Reel défile : 3 segments de progression
  const SEG = 55;
  const introShot = Math.min(2, Math.max(0, Math.floor((frame - 6) / SEG)));
  // 2. montage : tête de lecture
  const mont = lerp(frame, cf('monte') - 4, cf('publie') - 4, 0, 1, easeInOut);
  const snap = lerp(frame, cf('monte') - 4, cf('monte') + 14, 0, 1, easeInOut);
  const playShot = Math.min(3, Math.floor(mont * 4));
  const shot = frame < cf('editor') ? introShot : frame < cf('monte') - 4 ? 0 : playShot;
  const shotT = frame < cf('editor') ? ((frame - 6) % SEG) / SEG : frame < cf('monte') - 4 ? (frame - cf('editor')) / 300 : (mont * 4) % 1;
  const titleOn = Math.max(lerp(frame, cf('message'), cf('message') + 14, 0, 1), 0);
  // cadre : grand au départ, puis en aperçu dans l'éditeur
  const fw = 420 + (300 - 420) * ed, fy = 880 + (742 - 880) * ed + (1 - intro) * 900;
  const rows = [
    { k: 'rythme', I: IMusic, at: cf('rythme') },
    { k: 'images', I: IFilm, at: cf('images') },
    { k: 'message', I: IText, at: cf('message') },
  ];
  const playX = TX + mont * TW;
  return (
    <>
      <Background cam={{ y: -frame * 0.25 }} glow={0.25 * intro * (1 - ed) + 0.5 * phone * (1 - lerp(frame, ec, ec + 30, 0, 1))} />
      {/* éditeur */}
      {pub < 1 && (
        <AbsoluteFill style={{ opacity: 1 - pub, transform: `scale(${1 - pub * 0.08})`, filter: pub > 0.01 ? `blur(${pub * 10}px)` : undefined }}>
          <Frame916 x={540} y={fy} w={fw} opacity={clamp(intro * 1.6)} glow={1 - ed}>
            <ReelContent w={fw} h={(fw * 16) / 9} shot={shot} t={shotT} title={titleOn} ui={frame < cf('editor') + 20} />
            {/* progression façon story (introduction) */}
            <div style={{ position: 'absolute', left: fw * 0.05, right: fw * 0.05, top: fw * 0.05, display: 'flex', gap: 6, opacity: 1 - ed }}>
              {[0, 1, 2].map((i) => (
                <div key={i} style={{ flex: 1, height: 6, borderRadius: 3, background: 'rgba(255,255,255,0.3)', overflow: 'hidden' }}>
                  <div style={{ width: `${clamp((frame - 6 - i * SEG) / SEG) * 100}%`, height: '100%', background: '#fff' }} />
                </div>
              ))}
            </div>
          </Frame916>
          {/* panneau de pistes */}
          {frame >= cf('editor') && (
            <div style={{ position: 'absolute', left: PX, top: 1036 + (1 - panel) * 500, width: PW, height: 410, borderRadius: 30, ...glass(0.5), opacity: clamp(panel * 2), overflow: 'hidden' }}>
              {/* graduations */}
              {Array.from({ length: 9 }).map((_, i) => (
                <div key={i} style={{ position: 'absolute', left: TX + (i * TW) / 8, top: 22, width: 2, height: i % 2 ? 8 : 14, background: 'rgba(247,249,252,0.3)' }} />
              ))}
              {rows.map(({ k, I, at }, r) => {
                const on = spr(frame, at - 4, { damping: 16, stiffness: 140 });
                const hl = inOut(frame, at - 4, at + 40, 6, 20);
                const y = 58 + r * 116;
                return (
                  <div key={k}>
                    <div style={{ position: 'absolute', left: 24, top: y + 14, width: 64, height: 64, borderRadius: 32, background: hl > 0.1 ? `rgba(8,123,255,${0.2 + hl * 0.8})` : 'rgba(8,123,255,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: hl > 0.1 ? `0 0 ${24 * hl}px rgba(8,123,255,0.7)` : undefined }}>
                      <I size={32} color={hl > 0.5 ? '#fff' : C.light} stroke={2} />
                    </div>
                    <div style={{ position: 'absolute', left: TX, top: y, width: TW, height: 92, borderRadius: 14, background: 'rgba(247,249,252,0.04)', border: '1px solid rgba(247,249,252,0.07)' }} />
                    {frame >= at - 4 && k === 'rythme' && (
                      <div style={{ position: 'absolute', left: TX + 10, top: y + 10, width: (TW - 20) * clamp(on * 1.1), height: 72, overflow: 'hidden', display: 'flex', alignItems: 'center', gap: 4 }}>
                        {Array.from({ length: 66 }).map((_, i) => {
                          const beat = i % 8 === 0 ? 1 : 0.35 + rnd(i * 2.7) * 0.5;
                          const pulse = frame >= cf('monte') ? 1 + 0.25 * Math.max(0, Math.sin(frame / 6 + i)) * (Math.abs(TX + 10 + i * 9 - playX) < 40 ? 1 : 0) : 1;
                          return <div key={i} style={{ flex: '0 0 5px', height: `${beat * 90 * pulse}%`, borderRadius: 3, background: TX + 10 + i * 9 < playX ? C.light : 'rgba(0,168,255,0.55)' }} />;
                        })}
                      </div>
                    )}
                    {frame >= at - 4 && k === 'images' && SHOTS.map((s, i) => {
                      const ci = spr(frame, at - 4 + i * 5, { damping: 13, stiffness: 160 });
                      const gap = 26 * (1 - snap) + 4;
                      const cw = (TW - 20 - 3 * 4) / 4 - (26 * (1 - snap) * 3) / 4;
                      const x = TX + 10 + i * (cw + gap);
                      return (
                        <div key={i} style={{ position: 'absolute', left: x, top: y + 10 + (1 - ci) * -60, width: cw, height: 72, borderRadius: 10, overflow: 'hidden', opacity: clamp(ci * 2), border: playShot === i && frame >= cf('monte') ? `3px solid ${C.light}` : '3px solid transparent', boxSizing: 'border-box' }}>
                          <WoodPanel style={{ width: '100%', height: '100%' }} hue={s[0]} light={s[1]} angle={s[2]} />
                        </div>
                      );
                    })}
                    {frame >= at - 4 && k === 'message' && (
                      <div style={{ position: 'absolute', left: TX + 10 + (TW - 20) * 0.22, top: y + 16, width: (TW - 20) * 0.5 * clamp(on * 1.1), height: 60, borderRadius: 12, background: `linear-gradient(135deg, ${C.blue}, ${C.light})`, display: 'flex', alignItems: 'center', paddingLeft: 18, fontFamily: TITLE, fontWeight: 800, fontSize: 26, color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', boxSizing: 'border-box' }}>Sur mesure</div>
                    )}
                  </div>
                );
              })}
              {/* tête de lecture */}
              {frame >= cf('monte') - 6 && (
                <div style={{ position: 'absolute', left: playX - 2, top: 30, width: 4, height: 370, background: C.white, borderRadius: 2, boxShadow: '0 0 14px rgba(255,255,255,0.8)', opacity: lerp(frame, cf('monte') - 6, cf('monte'), 0, 1) }}>
                  <div style={{ position: 'absolute', left: -10, top: -6, width: 24, height: 16, borderRadius: 4, background: C.white }} />
                </div>
              )}
            </div>
          )}
          <Pill x={712} y={600} at={cf('imagine')} out={cf('publie') - 10} icon={IBulb} label="Idée" size={34} float={1} />
          <Pill x={140} y={800} at={cf('monte')} out={cf('publie') - 10} icon={IFilm} label="Montage" size={34} float={2} />
        </AbsoluteFill>
      )}
      {/* 3. publié */}
      {frame >= cf('publie') - 2 && frame < ec + 10 && (
        <>
          <Phone x={540} y={(1 - phone) * 1100 + 900} scale={0.9 * (1 - out * 0.15)} ry={-8 + phone * 5 + Math.sin(frame / 70) * 2} rx={4} opacity={clamp(phone * 2) * (1 - out)} blur={out * 12} sweepAt={cf('publie') + 20}>
            <ReelContent w={390} h={844} shot={Math.max(0, Math.floor((frame - cf('publie')) / 40)) % 4} t={((frame - cf('publie')) % 40) / 40} title={1} ui />
          </Phone>
          <Pill x={590} y={1180} at={cf('publie') + 16} out={ec - 14} icon={ISend} label="Publié" done={lerp(frame, cf('publie') + 34, cf('publie') + 40, 0, 1)} size={36} side={1} />
        </>
      )}
      <DemoTag y={1470} opacity={inOut(frame, cf('editor'), ec - 16, 20, 14)} />
      <Kinetic top={262} size={70} letter={-2} out={wf('s1.0') - 6} words={[{ t: 'Quelques secondes', at: wf('s0.0') }, { t: 'pour donner envie.', at: wf('s0:donner'), color: C.blue, br: true }]} />
      <Kinetic top={262} size={70} letter={-2} out={wf('s1:rythme') - 14} words={[{ t: 'Un bon Reel,', at: wf('s1.0') }]} />
      <Kinetic top={262} size={62} letter={-1.6} out={cf('imagine') - 8} words={[{ t: 'Un rythme,', at: wf('s1:rythme') - 4 }, { t: 'des images,', at: wf('s1:images') - 6, br: true }, { t: 'un message.', at: wf('s1:message') - 6, color: C.blue, br: true }]} />
      <Kinetic top={262} size={62} letter={-1.6} out={ec - 14} glow words={[{ t: 'On imagine,', at: wf('s2:imagine') - 6 }, { t: 'on monte,', at: wf('s2:monte') - 6, br: true }, { t: 'on publie.', at: wf('s2:publie') - 6, color: C.blue, br: true }]} />
      <EndCard at={ec} />
    </>
  );
};

export const W08: React.FC<{ safe?: boolean; cover?: string }> = ({ safe, cover }) => (
  <Shell tl={tlData as unknown as Timeline} safe={safe} cover={cover}><Scene /></Shell>
);
