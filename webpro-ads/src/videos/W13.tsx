import React from 'react';
import { useCurrentFrame } from 'remotion';
import tlData from '../../data/timeline/w13.json';
import { Shell } from '../components/Shell';
import { Background } from '../components/Background';
import { Kinetic } from '../components/Kinetic';
import { Phone, DemoTag } from '../components/Devices';
import { EndCard } from '../components/EndCard';
import { glass, ProfileScreen, Ripple, Touch } from '../components/Kit2';
import { IScissors, ISparkle, IDumbbell, ICamera, ICheck, IPhone, IMsg, IUsers, IMobile } from '../components/Icons';
import { useTL, Timeline } from '../lib/timeline';
import { spr, lerp, inOut, easeInOut, clamp } from '../lib/anim';
import { C, TEXT, TITLE } from '../theme';

const S = { plum: '#3B2B3F', rose: '#E7B7B0', sand: '#F4ECE6', gold: '#C9A46A', ink: '#241C26' };
const CARDS = [
  { I: IScissors, t: 'Coiffeurs,' }, { I: ISparkle, t: 'Esthéticiennes,' }, { I: IDumbbell, t: 'Coachs,' }, { I: ICamera, t: 'Photographes…' },
];

/* ---------- vignettes « Salon Exemple » (sans visage) ---------- */
const ic = (I: React.FC<any>, bg: string, fg: string) => (s: number) => (
  <div style={{ width: s, height: s, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><I size={s * 0.42} color={fg} stroke={1.8} /></div>
);
const tx = (t: string, bg: string, fg: string) => (s: number) => (
  <div style={{ width: s, height: s, background: bg, color: fg, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', fontFamily: TITLE, fontWeight: 800, fontSize: s * 0.15, lineHeight: 1.05, padding: s * 0.1, boxSizing: 'border-box' }}>{t}</div>
);
const swatch = (cs: string[]) => (s: number) => (
  <div style={{ width: s, height: s, background: S.sand, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: s * 0.04 }}>
    {cs.map((c, i) => <div key={i} style={{ width: s * 0.16, height: s * 0.5, borderRadius: s * 0.08, background: c, transform: `translateY(${(i - 1) * s * 0.05}px)` }} />)}
  </div>
);
const TILES = [ic(IScissors, S.plum, S.rose), tx('Nouveau soin', S.rose, S.ink), swatch(['#7A4B3A', '#B9835A', '#E2C08D']), tx('Sur rendez-vous', S.sand, S.plum), ic(ISparkle, S.gold, S.ink), swatch(['#3B2B3F', '#8C5E7A', '#E7B7B0']), ic(ICamera, S.ink, S.gold), tx('Avant / après', S.plum, S.sand), ic(IDumbbell, S.sand, S.plum)];

/** Site mobile fictif « Salon Exemple » + feuille de contact. */
const SalonSite: React.FC<{ sheet: number; tap: number }> = ({ sheet, tap }) => (
  <div style={{ width: 390, height: 844, background: S.sand, position: 'relative', overflow: 'hidden', fontFamily: TEXT, color: S.ink }}>
    <div style={{ position: 'absolute', left: 20, right: 20, top: 60, height: 48, display: 'flex', alignItems: 'center', gap: 10 }}>
      <div style={{ width: 38, height: 38, borderRadius: 19, background: S.plum, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><IScissors size={20} color={S.rose} stroke={2} /></div>
      <div style={{ fontFamily: TITLE, fontWeight: 800, fontSize: 18 }}>Salon Exemple</div>
    </div>
    <div style={{ position: 'absolute', left: 20, right: 20, top: 122, height: 230, borderRadius: 22, background: `linear-gradient(150deg, ${S.plum}, #5A3E5E)`, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', right: -40, top: -30, width: 200, height: 200, borderRadius: '50%', background: 'rgba(231,183,176,0.35)' }} />
      <div style={{ position: 'absolute', right: 40, bottom: -50, width: 140, height: 140, borderRadius: '50%', background: 'rgba(201,164,106,0.4)' }} />
      <div style={{ position: 'absolute', left: 22, top: 34, fontFamily: TITLE, fontWeight: 800, fontSize: 32, lineHeight: 1.05, color: S.sand }}>Coiffure<br />& soins</div>
      <div style={{ position: 'absolute', left: 22, top: 120, width: 150, height: 9, borderRadius: 5, background: 'rgba(244,236,230,0.45)' }} />
      <div style={{ position: 'absolute', left: 22, top: 162, padding: '12px 20px', borderRadius: 24, background: S.rose, fontWeight: 700, fontSize: 15, color: S.ink, transform: `scale(${1 - tap * 0.06})` }}>Nous contacter</div>
    </div>
    <div style={{ position: 'absolute', left: 20, top: 378, fontFamily: TITLE, fontWeight: 800, fontSize: 19 }}>Prestations</div>
    {['Coupe', 'Couleur', 'Soin'].map((t, i) => (
      <div key={t} style={{ position: 'absolute', left: 20, right: 20, top: 414 + i * 70, height: 58, borderRadius: 14, background: '#FFFFFF', display: 'flex', alignItems: 'center', gap: 12, padding: '0 16px', boxSizing: 'border-box', boxShadow: '0 4px 12px rgba(36,28,38,0.06)' }}>
        <div style={{ width: 10, height: 10, borderRadius: 5, background: [S.rose, S.gold, S.plum][i] }} />
        <div style={{ fontWeight: 700, fontSize: 16 }}>{t}</div>
        <div style={{ flex: 1 }} />
        <div style={{ width: 70, height: 8, borderRadius: 4, background: 'rgba(36,28,38,0.12)' }} />
      </div>
    ))}
    {/* voile + feuille de contact */}
    <div style={{ position: 'absolute', inset: 0, background: '#000', opacity: sheet * 0.45 }} />
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 300, borderRadius: '26px 26px 0 0', background: '#FFFFFF', transform: `translateY(${(1 - sheet) * 320}px)`, padding: '18px 20px', boxSizing: 'border-box' }}>
      <div style={{ width: 44, height: 5, borderRadius: 3, background: '#D8D2D8', margin: '0 auto 18px' }} />
      <div style={{ fontFamily: TITLE, fontWeight: 800, fontSize: 21, marginBottom: 16 }}>Nous contacter</div>
      {[{ I: IPhone, t: 'Appeler', bg: `linear-gradient(135deg, ${C.blue}, ${C.light})`, fg: '#fff' }, { I: IMsg, t: 'Envoyer un message', bg: '#F1ECEF', fg: S.ink }].map(({ I, t, bg, fg }) => (
        <div key={t} style={{ height: 62, borderRadius: 31, background: bg, color: fg, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, fontWeight: 700, fontSize: 17, marginBottom: 12 }}>
          <I size={20} color={fg} stroke={2.2} /> {t}
        </div>
      ))}
    </div>
  </div>
);

const Scene: React.FC = () => {
  const frame = useCurrentFrame();
  const { wf, cf, f, tl } = useTL();
  const ec = f(tl.endcard);
  const tc = [cf('t1'), cf('t2'), cf('t3'), cf('t4')];
  // carrousel : l'index suit la voix
  const idx = tc.reduce((a, t, i) => a + (i ? spr(frame, t - 6, { damping: 18, stiffness: 120 }) : 0), 0);
  const carIn = spr(frame, tc[0] - 6, { damping: 16, stiffness: 110 });
  const gather = lerp(frame, cf('compte') - 10, cf('compte') + 20, 0, 1, easeInOut);
  const rowOut = lerp(frame, cf('profil') - 18, cf('profil') + 4, 0, 1, easeInOut);
  const ph = spr(frame, cf('profil') - 14, { damping: 18, stiffness: 85 });
  const toSite = lerp(frame, cf('site') - 8, cf('site') + 16, 0, 1, easeInOut);
  const tapP = Math.max(0, lerp(frame, cf('contact') - 10, cf('contact') - 4, 0, 1) - lerp(frame, cf('contact') - 2, cf('contact') + 6, 0, 1));
  const sheet = spr(frame, cf('contact'), { damping: 18, stiffness: 120 });
  const ok = lerp(frame, cf('ok'), cf('ok') + 10, 0, 1);
  const out = lerp(frame, ec - 16, ec + 8, 0, 1, easeInOut);
  const PS = 0.86, PY = 950, PX = 470;
  const X0 = PX - 215 * PS + 20 * PS, Y0 = PY - 442 * PS + 20 * PS;
  // étapes : profil, site, contact
  const steps = [{ I: IUsers, at: cf('profil') }, { I: IMobile, at: cf('site') }, { I: IPhone, at: cf('contact') }];
  return (
    <>
      <Background cam={{ y: -frame * 0.25 }} glow={0.3 * carIn * (1 - rowOut) + 0.35 * ph * (1 - lerp(frame, ec, ec + 30, 0, 1)) + ok * 0.2 * (1 - out)} />
      {/* carrousel des métiers → rangée */}
      {rowOut < 1 && CARDS.map(({ I }, i) => {
        const d = i - idx;
        const cx0 = 540 + d * 330, s0 = clamp(1 - Math.abs(d) * 0.32, 0.5, 1), o0 = clamp(1 - Math.abs(d) * 0.7, 0, 1);
        const cx1 = 540 + (i - 1.5) * 190, s1 = 0.45, o1 = 1;
        const cx = cx0 + (cx1 - cx0) * gather, s = s0 + (s1 - s0) * gather, op = (o0 + (o1 - o0) * gather) * clamp(carIn * 1.5) * (1 - rowOut);
        const cy = 860 - rowOut * 60;
        const active = clamp(1 - Math.abs(d) * 2) * (1 - gather);
        return (
          <div key={i} style={{ position: 'absolute', left: cx - 190, top: cy - 190, width: 380, height: 380, borderRadius: 60, ...glass(0.3 + active * 0.65), transform: `scale(${s * (0.9 + 0.1 * carIn)})`, opacity: op, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: `0 30px 60px rgba(0,0,0,0.5), 0 0 ${70 * active}px rgba(8,123,255,0.45)`, filter: rowOut > 0.01 ? `blur(${rowOut * 8}px)` : undefined }}>
            <I size={190} color={active > 0.5 ? C.white : C.light} stroke={1.4} />
          </div>
        );
      })}
      {/* le téléphone : profil → site → contact */}
      {frame >= cf('profil') - 16 && frame < ec + 10 && (
        <Phone x={PX} y={(1 - ph) * 1000 + PY} scale={PS * (1 - out * 0.1)} rx={3} ry={Math.sin(frame / 80) * 2} opacity={clamp(ph * 2) * (1 - out)} blur={out * 10} sweepAt={cf('site') + 18}>
          <div style={{ position: 'relative', width: 390, height: 844, overflow: 'hidden' }}>
            <div style={{ position: 'absolute', inset: 0, transform: `translateX(${-toSite * 390}px)` }}>
              <ProfileScreen name="Salon Exemple" sub="Coiffure & soins · Doubs" initials="SE" avatarBg={S.plum} avatarFg={S.rose} tiles={TILES} reveal={(i) => lerp(frame, cf('profil') + i * 3, cf('profil') + 14 + i * 3, 0, 1)} />
            </div>
            <div style={{ position: 'absolute', inset: 0, transform: `translateX(${(1 - toSite) * 390}px)` }}>
              <SalonSite sheet={sheet} tap={tapP} />
              <Ripple at={cf('contact') - 4} x={110} y={306} r={50} color="#fff" />
              <Touch x={110} y={312} o={inOut(frame, cf('contact') - 22, cf('contact') + 4, 8, 8)} press={tapP} />
            </div>
          </div>
        </Phone>
      )}
      {/* repères d'étapes sur le côté, cochés à la fin */}
      {steps.map(({ I, at }, i) => {
        const p = spr(frame, at, { damping: 14, stiffness: 150 });
        if (frame < at - 2) return null;
        const done = clamp(ok * 3 - i * 0.6);
        const y = 640 + i * 150;
        return (
          <div key={i} style={{ position: 'absolute', left: X0 + 390 * PS + 40, top: y, width: 96, height: 96, borderRadius: 48, background: done > 0.5 ? `linear-gradient(135deg, ${C.blue}, ${C.light})` : 'rgba(8,123,255,0.16)', border: `1.5px solid ${C.blue}`, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: clamp(p * 2) * (1 - out), transform: `scale(${0.7 + 0.3 * p})`, boxShadow: done > 0.5 ? '0 0 30px rgba(8,123,255,0.6)' : undefined }}>
            {done > 0.5 ? <ICheck size={46} color="#fff" stroke={3} /> : <I size={44} color={C.light} stroke={2} />}
          </div>
        );
      })}
      <DemoTag y={1424} opacity={inOut(frame, cf('profil'), ec - 16, 20, 14)} />
      {CARDS.map(({ t }, i) => (
        <Kinetic key={i} top={262} size={74} letter={-2.2} out={i < 3 ? tc[i + 1] - 8 : cf('compte') - 12} words={[{ t, at: wf(`s0.${i}`) }]} />
      ))}
      <Kinetic top={262} size={66} letter={-1.8} out={cf('profil') - 10} glow words={[{ t: 'Votre présence', at: wf('s0:votre') - 4 }, { t: 'en ligne', at: wf('s0:en') - 4, color: C.blue, br: true }, { t: 'compte.', at: wf('s0:compte') - 4, color: C.blue }]} />
      <Kinetic top={262} size={62} letter={-1.6} out={ec - 14} words={[{ t: 'Un profil soigné,', at: wf('s1.0') }, { t: 'un site clair,', at: wf('s1:site') - 8, br: true }, { t: 'un contact simple.', at: wf('s1:contact') - 8, color: C.blue, br: true }]} />
      <EndCard at={ec} />
    </>
  );
};

export const W13: React.FC<{ safe?: boolean; cover?: string }> = ({ safe, cover }) => (
  <Shell tl={tlData as unknown as Timeline} safe={safe} cover={cover}><Scene /></Shell>
);
