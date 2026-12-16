import React from 'react';
import { useCurrentFrame } from 'remotion';
import tlData from '../../data/timeline/w12.json';
import { Shell } from '../components/Shell';
import { Background } from '../components/Background';
import { Kinetic } from '../components/Kinetic';
import { Phone, DemoTag } from '../components/Devices';
import { EndCard } from '../components/EndCard';
import { TraceLine } from '../components/TraceLine';
import { Pill, Storefront, ProfileScreen, Touch, Ripple } from '../components/Kit2';
import { ITag, IBag, ICal, ICheck } from '../components/Icons';
import { useTL, Timeline } from '../lib/timeline';
import { spr, lerp, inOut, easeInOut, clamp } from '../lib/anim';
import { C, TEXT, TITLE } from '../theme';

const K = { cream: '#F3E9DC', mustard: '#E9C46A', teal: '#2A9D8F', coral: '#E76F51', navy: '#264653' };

/* ---------- vignettes produits (fictives) ---------- */
const Jar: React.FC<{ s: number; x: number; y: number; body: string; lid: string; w?: number }> = ({ s, x, y, body, lid, w = 0.34 }) => (
  <div style={{ position: 'absolute', left: s * x, top: s * y }}>
    <div style={{ position: 'absolute', left: s * 0.02, top: 0, width: s * (w - 0.04), height: s * 0.08, borderRadius: s * 0.02, background: lid }} />
    <div style={{ position: 'absolute', left: 0, top: s * 0.07, width: s * w, height: s * w * 1.2, borderRadius: s * 0.05, background: body, boxShadow: 'inset -6px 0 0 rgba(0,0,0,0.1)' }}>
      <div style={{ position: 'absolute', left: '18%', right: '18%', top: '35%', height: '26%', borderRadius: 4, background: 'rgba(255,255,255,0.8)' }} />
    </div>
  </div>
);
const txt = (t: string, bg: string, fg: string) => (s: number) => (
  <div style={{ width: s, height: s, background: bg, color: fg, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', fontFamily: TITLE, fontWeight: 800, fontSize: s * 0.15, lineHeight: 1.05, padding: s * 0.1, boxSizing: 'border-box' }}>{t}</div>
);
const box = (bg: string, children: (s: number) => React.ReactNode) => (s: number) => <div style={{ width: s, height: s, background: bg, position: 'relative', overflow: 'hidden' }}>{children(s)}</div>;
const TILES = [
  box(K.cream, (s) => <Jar s={s} x={0.33} y={0.22} body={K.mustard} lid={K.navy} />),
  txt('Arrivage', K.navy, K.mustard),
  box(K.coral, (s) => <><div style={{ position: 'absolute', left: s * 0.22, top: s * 0.3, width: s * 0.56, height: s * 0.44, borderRadius: s * 0.03, background: K.cream }} /><div style={{ position: 'absolute', left: s * 0.47, top: s * 0.3, width: s * 0.06, height: s * 0.44, background: K.navy }} /><div style={{ position: 'absolute', left: s * 0.22, top: s * 0.46, width: s * 0.56, height: s * 0.06, background: K.navy }} /></>),
  txt('Nouveautés', K.cream, K.coral),
  box(K.navy, (s) => <><Jar s={s} x={0.1} y={0.34} body={K.coral} lid={K.cream} w={0.24} /><Jar s={s} x={0.38} y={0.3} body={K.mustard} lid={K.cream} w={0.24} /><Jar s={s} x={0.66} y={0.34} body={K.teal} lid={K.cream} w={0.24} /></>),
  box(K.teal, (s) => <><div style={{ position: 'absolute', left: s * 0.42, top: s * 0.14, width: s * 0.16, height: s * 0.16, borderRadius: s * 0.03, background: K.cream }} /><div style={{ position: 'absolute', left: s * 0.32, top: s * 0.28, width: s * 0.36, height: s * 0.56, borderRadius: `${s * 0.12}px ${s * 0.12}px ${s * 0.05}px ${s * 0.05}px`, background: K.cream }} /></>),
  txt('En vitrine', K.mustard, K.navy),
  box(K.cream, (s) => <><div style={{ position: 'absolute', left: s * 0.26, top: s * 0.34, width: s * 0.48, height: s * 0.46, borderRadius: s * 0.05, background: K.teal }} /><div style={{ position: 'absolute', left: s * 0.36, top: s * 0.2, width: s * 0.28, height: s * 0.2, borderRadius: `${s * 0.14}px ${s * 0.14}px 0 0`, border: `${s * 0.03}px solid ${K.teal}`, borderBottom: 'none', boxSizing: 'border-box' }} /></>),
  box(K.mustard, (s) => <Jar s={s} x={0.33} y={0.22} body={K.coral} lid={K.navy} />),
];
const STORIES = [{ label: 'Nouveautés', c: K.coral }, { label: 'Arrivages', c: K.teal }, { label: 'Événements', c: K.mustard }, { label: 'Vitrine', c: K.navy }];

/** petit téléphone d'un client (silhouette) recevant la story */
const MiniPhone: React.FC<{ x: number; y: number; p: number; hl: number; c: string }> = ({ x, y, p, hl, c }) => {
  if (p <= 0) return null;
  return (
    <div style={{ position: 'absolute', left: x - 62, top: y - 124, width: 124, height: 248, borderRadius: 26, background: 'linear-gradient(150deg,#2f343c,#0e1014 50%,#22262d)', padding: 6, boxSizing: 'border-box', opacity: clamp(p * 2), transform: `scale(${0.6 + 0.4 * p})`, boxShadow: `0 20px 40px rgba(0,0,0,0.55), 0 0 ${40 * hl}px rgba(8,123,255,${0.6 * hl})` }}>
      <div style={{ width: '100%', height: '100%', borderRadius: 21, background: '#0F1114', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', left: 28, top: 52, width: 56, height: 56, borderRadius: '50%', padding: 3, background: hl > 0.5 ? `linear-gradient(135deg,${C.blue},${C.light})` : '#2A2E35' }}>
          <div style={{ width: '100%', height: '100%', borderRadius: '50%', background: c, border: '3px solid #0F1114', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: TITLE, fontWeight: 800, fontSize: 15, color: '#fff' }}>BE</div>
        </div>
        <div style={{ position: 'absolute', left: 16, right: 16, top: 128, height: 8, borderRadius: 4, background: 'rgba(255,255,255,0.35)' }} />
        <div style={{ position: 'absolute', left: 28, right: 28, top: 146, height: 7, borderRadius: 4, background: 'rgba(255,255,255,0.18)' }} />
      </div>
    </div>
  );
};

const Scene: React.FC = () => {
  const frame = useCurrentFrame();
  const { wf, cf, f, tl } = useTL();
  const ec = f(tl.endcard);
  const shop = spr(frame, 4, { damping: 18, stiffness: 80 });
  const shopOut = lerp(frame, cf('online') - 16, cf('online') + 14, 0, 1, easeInOut);
  const ph = spr(frame, cf('online') - 10, { damping: 18, stiffness: 85 });
  const far = lerp(frame, cf('partout') - 14, cf('partout') + 14, 0, 1, easeInOut);
  const out = lerp(frame, ec - 16, ec + 8, 0, 1, easeInOut);
  const PS = 0.85 - far * 0.2, PY = 960;
  // repère des bulles de stories (téléphone posé, avant la réduction)
  const X0 = 540 - 215 * 0.85 + 20 * 0.85, Y0 = PY - 442 * 0.85 + 20 * 0.85;
  const bubble = (i: number) => [X0 + 0.85 * (55 + i * 84), Y0 + 0.85 * 253];
  const st = cf('stories');
  const storyHl = 0.75 * lerp(frame, st + 10, st + 32, 0, 1) + 0.25 * lerp(frame, cf('follow') - 10, cf('follow'), 0, 1);
  const press = Math.max(0, lerp(frame, cf('follow') - 4, cf('follow') + 2, 0, 1) - lerp(frame, cf('follow') + 6, cf('follow') + 14, 0, 1));
  const followed = lerp(frame, cf('follow') + 2, cf('follow') + 8, 0, 1);
  const tags = [
    { I: ITag, label: 'Nouveautés', x: 150, y: 720, at: cf('tag1'), side: -1 },
    { I: IBag, label: 'Arrivages', x: 556, y: 900, at: cf('tag2'), side: 1 },
    { I: ICal, label: 'Événements', x: 170, y: 1080, at: cf('tag3'), side: -1 },
  ];
  const minis = [{ x: 228, y: 620, c: K.coral }, { x: 846, y: 680, c: K.teal }, { x: 236, y: 1200, c: K.mustard }, { x: 840, y: 1150, c: K.navy }];
  return (
    <>
      <Background cam={{ y: -frame * 0.25 }} glow={0.3 * shop * (1 - shopOut) + 0.4 * ph * (1 - lerp(frame, ec, ec + 30, 0, 1))} />
      {/* la boutique */}
      {shopOut < 1 && (
        <div style={{ position: 'absolute', left: 540 - 380, top: 470 + (1 - shop) * 900, width: 760, height: 900, transform: `scale(${0.78 * (1 - shopOut * 0.35)})`, transformOrigin: '380px 450px', opacity: clamp(shop * 2) * (1 - shopOut), filter: shopOut > 0.01 ? `blur(${shopOut * 10}px)` : undefined }}>
          <Storefront shutter={0} light={0.55 + 0.25 * Math.sin(frame / 50)} night={0} sign="open" />
        </div>
      )}
      {/* la boutique en ligne */}
      {frame >= cf('online') - 12 && frame < ec + 10 && (
        <Phone x={540} y={(1 - ph) * 1000 + PY} scale={PS * (1 - out * 0.1)} rx={3} opacity={clamp(ph * 2) * (1 - out)} blur={out * 10} sweepAt={cf('online') + 24}>
          <div style={{ position: 'relative', width: 390, height: 844 }}>
            <ProfileScreen name="Boutique Exemple" sub="Épicerie fine · Doubs" initials="BE" avatarBg={K.navy} avatarFg={K.mustard} tiles={TILES} stories={STORIES} storyHl={storyHl} reveal={(i) => lerp(frame, cf('online') + 10 + i * 3, cf('online') + 24 + i * 3, 0, 1)} />
            <div style={{ position: 'absolute', left: 20, top: 164, width: 170, height: 40, borderRadius: 10, background: '#24272C', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontFamily: TEXT, fontWeight: 600, fontSize: 15, color: '#fff', opacity: followed }}>
              <ICheck size={16} color={C.light} stroke={3} /> Abonné
            </div>
            <Ripple at={cf('follow')} x={105} y={184} r={50} color="#fff" />
            <Touch x={105} y={190} o={inOut(frame, cf('follow') - 16, cf('follow') + 10, 8, 10)} press={press} />
          </div>
        </Phone>
      )}
      {/* les étiquettes rejoignent les stories */}
      {tags.map(({ I, label, x, y, at, side }, i) => {
        const go = lerp(frame, st - 8 + i * 6, st + 14 + i * 6, 0, 1, easeInOut);
        if (go >= 1) return null;
        const w = 112 + 23.5 * label.length, cx = x + w / 2, cy = y + 42;
        const [bx, by] = bubble(i);
        return (
          <div key={i} style={{ position: 'absolute', inset: 0, transform: `translate(${(bx - cx) * go}px, ${(by - cy) * go}px) scale(${1 - 0.8 * go})`, transformOrigin: `${cx}px ${cy}px`, opacity: 1 - lerp(frame, st + 8 + i * 6, st + 14 + i * 6, 0, 1) }}>
            <Pill x={x} y={y} at={at} icon={I} label={label} side={side} float={i + 1} />
          </div>
        );
      })}
      {/* où qu'ils soient */}
      {minis.map((m, i) => {
        const p = spr(frame, cf('partout') + i * 6, { damping: 14, stiffness: 140 });
        const hl = inOut(frame, cf('partout') + 18 + i * 6, ec - 16, 6, 14);
        const sx = 540 + (m.x < 540 ? -120 : 120), sy = m.y < 900 ? 800 : 1080;
        return (
          <React.Fragment key={i}>
            <TraceLine d={`M ${sx} ${sy} Q ${(sx + m.x) / 2} ${Math.min(sy, m.y) - 80} ${m.x} ${m.y}`} start={cf('partout') + i * 6} dur={22} tail={0.6} width={4} fadeOut={ec - 20} />
            <div style={{ opacity: 1 - out }}><MiniPhone x={m.x} y={m.y} p={p} hl={hl} c={m.c} /></div>
          </React.Fragment>
        );
      })}
      <DemoTag y={1424} opacity={inOut(frame, cf('online'), ec - 16, 20, 14)} />
      <Kinetic top={262} size={84} letter={-2.6} out={wf('s1.0') - 8} words={[{ t: 'Commerçants', at: wf('s0.0'), color: C.blue }]} />
      <Kinetic top={262} size={64} letter={-1.8} out={wf('s1:et') - 6} words={[{ t: 'Faites vivre', at: wf('s1.0') }, { t: 'votre boutique', at: wf('s1:votre') - 4, br: true }, { t: 'en ligne.', at: wf('s1:en') - 4, color: C.blue, br: true }]} />
      <Kinetic top={262} size={62} letter={-1.6} out={ec - 14} glow words={[{ t: 'Vos clients', at: wf('s1:vos') - 4 }, { t: 'suivent', at: wf('s1:suivent') - 4 }, { t: 'votre actualité,', at: wf('s1.10') - 4, br: true }, { t: "où qu'ils soient.", at: wf('s1:ou') - 4, color: C.blue, br: true }]} />
      <EndCard at={ec} />
    </>
  );
};

export const W12: React.FC<{ safe?: boolean; cover?: string }> = ({ safe, cover }) => (
  <Shell tl={tlData as unknown as Timeline} safe={safe} cover={cover}><Scene /></Shell>
);
