import React from 'react';
import { useCurrentFrame } from 'remotion';
import tlData from '../../data/timeline/x1.json';
import { Shell } from '../components/Shell';
import { Background } from '../components/Background';
import { Kinetic } from '../components/Kinetic';
import { Phone, Laptop, DemoTag, LightSweep } from '../components/Devices';
import { EndCard } from '../components/EndCard';
import { TraceLine } from '../components/TraceLine';
import { glass, Ripple, Touch, Pill } from '../components/Kit2';
import { JardinsSite, JD, J, ILeaf, Tablet } from '../components/Jardins';
import { ISearch, IPhone, ICamera, IPen, ICheck, ISparkle, IMail } from '../components/Icons';
import { useTL, Timeline } from '../lib/timeline';
import { spr, lerp, inOut, easeInOut, clamp } from '../lib/anim';
import { C, TEXT, TITLE } from '../theme';

/* Vidéo 1 (série 3) — « Votre site vitrine » : visite guidée d'un site fictif, section par section. */

const WIN = { x: 150, y: 520, w: 780, h: 940, bar: 50 };
const K0 = WIN.w / 1280;
const VH = WIN.h - WIN.bar; // hauteur utile de la fenêtre
const HVIEW = VH / K0;

type Cam = { fx: number; fy: number; z: number };

/** Carte de visite fictive (aucun numéro réel). */
const BizCard: React.FC = () => (
  <div style={{ position: 'absolute', inset: 0, padding: '42px 46px', boxSizing: 'border-box' }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
      <div style={{ width: 84, height: 84, borderRadius: 24, background: J.deep, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ILeaf size={48} color={J.mint} stroke={2} /></div>
      <div>
        <div style={{ fontFamily: TITLE, fontWeight: 800, fontSize: 46, color: C.white, letterSpacing: -1 }}>Jardins Exemple</div>
        <div style={{ fontFamily: TEXT, fontWeight: 500, fontSize: 26, color: C.grey, marginTop: 6 }}>Paysagiste · Doubs</div>
      </div>
    </div>
    <div style={{ marginTop: 44, display: 'flex', flexDirection: 'column', gap: 16 }}>
      {[IPhone, IMail].map((I, k) => (
        <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <I size={28} color={C.light} />
          <div style={{ height: 14, width: k ? 300 : 220, borderRadius: 7, background: 'rgba(247,249,252,0.22)' }} />
        </div>
      ))}
    </div>
  </div>
);

/** Étape du parcours « tout à distance » : la carte apparaît d'abord vide (numéro seul) à `ghost`, puis se remplit à `at`. */
const Step: React.FC<{ y: number; at: number; ghost: number; n: string; icon: React.ReactNode; title: string; sub: string; badge?: React.ReactNode; hl?: number }> = ({ y, at, ghost, n, icon, title, sub, badge, hl = 0 }) => {
  const frame = useCurrentFrame();
  if (frame < ghost - 2) return null;
  const g = spr(frame, ghost, { damping: 18, stiffness: 120 });
  const p = frame < at - 2 ? 0 : spr(frame, at, { damping: 16, stiffness: 130 });
  const on = clamp(p * 1.6);
  return (
    <div style={{ position: 'absolute', left: WIN.x, width: WIN.w, top: y, height: 150, borderRadius: 36, ...glass(0.25 + on * 0.2 + hl * 0.45), display: 'flex', alignItems: 'center', gap: 28, padding: '0 32px', boxSizing: 'border-box',
      opacity: clamp(g * 1.4) * (0.42 + 0.58 * on), transform: `translateY(${(1 - g) * 40}px) scale(${0.95 + 0.05 * g + hl * 0.02})`, boxShadow: `0 20px 50px rgba(0,0,0,0.55), 0 0 ${30 + hl * 40}px rgba(8,123,255,${(0.2 + hl * 0.35) * on})` }}>
      <div style={{ position: 'relative', width: 78, height: 78, borderRadius: 39, flex: 'none', background: on > 0 ? `linear-gradient(135deg, ${C.blue}, ${C.light})` : 'rgba(247,249,252,0.08)', border: on > 0 ? 'none' : '2px solid rgba(247,249,252,0.25)', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: `0 8px 24px rgba(8,123,255,${0.45 * on})` }}>
        <div style={{ position: 'absolute', fontFamily: TITLE, fontWeight: 800, fontSize: 28, color: C.white, opacity: 1 - on }}>{n}</div>
        <div style={{ opacity: on, transform: `scale(${0.6 + 0.4 * on})`, display: 'flex' }}>{icon}</div>
      </div>
      <div style={{ flex: 1, position: 'relative', height: 90 }}>
        <div style={{ position: 'absolute', left: 0, top: 18, display: 'flex', flexDirection: 'column', gap: 16, opacity: 1 - on }}>
          <div style={{ height: 18, width: 300, borderRadius: 9, background: 'rgba(247,249,252,0.16)' }} />
          <div style={{ height: 12, width: 210, borderRadius: 6, background: 'rgba(247,249,252,0.10)' }} />
        </div>
        <div style={{ position: 'absolute', left: 0, top: 4, opacity: on, transform: `translateX(${(1 - p) * -40}px)` }}>
          <div style={{ fontFamily: TITLE, fontWeight: 800, fontSize: 39, color: C.white, letterSpacing: -0.8, whiteSpace: 'nowrap' }}>{title}</div>
          <div style={{ fontFamily: TEXT, fontWeight: 500, fontSize: 27, color: C.grey, marginTop: 6, whiteSpace: 'nowrap' }}>{sub}</div>
        </div>
      </div>
      {badge}
    </div>
  );
};

const Badge: React.FC<{ at: number; children: React.ReactNode }> = ({ at, children }) => {
  const frame = useCurrentFrame();
  if (frame < at) return null;
  const s = spr(frame, at, { damping: 11, stiffness: 180 });
  return <div style={{ flex: 'none', height: 58, padding: '0 22px', borderRadius: 29, background: `linear-gradient(135deg, ${C.blue}, ${C.light})`, display: 'flex', alignItems: 'center', gap: 10, fontFamily: TITLE, fontWeight: 800, fontSize: 27, color: '#fff', transform: `scale(${0.4 + 0.6 * s})`, opacity: clamp(s * 2), boxShadow: '0 10px 30px rgba(8,123,255,0.5)' }}>{children}</div>;
};

const DevLabel: React.FC<{ cx: number; y: number; at: number; text: string; out: number }> = ({ cx, y, at, text, out }) => {
  const frame = useCurrentFrame();
  const p = spr(frame, at, { damping: 15, stiffness: 150 });
  const o = lerp(frame, out, out + 14, 1, 0);
  if (frame < at || o <= 0) return null;
  return <div style={{ position: 'absolute', left: cx, top: y, transform: `translateX(-50%) translateY(${(1 - p) * 16}px)`, opacity: clamp(p * 1.5) * o, height: 46, padding: '0 20px', borderRadius: 23, ...glass(0.6), display: 'flex', alignItems: 'center', fontFamily: TEXT, fontWeight: 700, fontSize: 22, color: C.white, whiteSpace: 'nowrap' }}>{text}</div>;
};

const Scene: React.FC = () => {
  const frame = useCurrentFrame();
  const { wf, cf, f, tl } = useTL();
  const ec = f(tl.endcard);
  const K = {
    search: cf('search'), load: cf('load'), impression: cf('impression'), contact: cf('contact'), surmesure: cf('surmesure'), act: cf('act'), services: cf('services'), real: cf('real'), hours: cf('hours'), map: cf('map'),
    call: cf('call'), tap: cf('tap'), form: cf('form'), devices: cf('devices'), lap: cf('d_lap'), tab: cf('d_tab'), ph: cf('d_ph'), dist: cf('dist'), talk: cf('talk'), visio: cf('visio'),
    maquette: cf('maquette'), free: cf('free'), valid: cf('valid'), online: cf('online'),
  };

  /* ---- carte → barre de recherche → fenêtre ---- */
  const cardIn = spr(frame, 8, { damping: 17, stiffness: 90 });
  const morph = lerp(frame, K.search - 4, K.search + 22, 0, 1, easeInOut);
  const typed = 'jardins exemple'.slice(0, Math.round(15 * lerp(frame, K.search + 18, K.search + 62, 0, 1)));
  const toWin = lerp(frame, K.load - 6, K.load + 26, 0, 1, easeInOut);
  const winOpen = lerp(frame, K.load, K.load + 32, 0, 1, easeInOut);
  const loading = lerp(frame, K.load + 6, K.load + 54, 0, 1);
  const pageO = lerp(frame, K.load + 22, K.load + 46, 0, 1);
  // boîte animée : carte (640×330) → barre (780×110) → barre d'adresse de la fenêtre
  const bw = 640 + 140 * morph, bh = 330 - 220 * morph;
  const bx = 540 - bw / 2, by = 880 - bh / 2 - 180 * morph;
  const boxX = bx + (WIN.x - bx) * toWin, boxY = by + (WIN.y - by) * toWin, boxW = bw + (WIN.w - bw) * toWin, boxH = bh + (WIN.bar - bh) * toWin;
  const boxO = (frame < K.load + 26 ? 1 : 0) * clamp(cardIn * 2);

  /* ---- caméra de la visite ---- */
  const keys: [number, Cam][] = [
    [0, { fx: 640, fy: HVIEW / 2, z: 1 }],
    [K.surmesure, { fx: 640, fy: HVIEW / 2 + 30, z: 1.03 }],
    [K.contact, { fx: 1280, fy: 0, z: 1.22 }],
    [K.act, { fx: 640, fy: 362, z: 1.06 }],
    [K.services, { fx: 640, fy: 846, z: 1.08 }],
    [K.real, { fx: 640, fy: 1262, z: 1.08 }],
    [K.hours, { fx: 640, fy: 1686, z: 1.06 }],
    [K.call, { fx: 0, fy: 2136, z: 1.22 }],
    [K.form, { fx: 1280, fy: 2136, z: 1.22 }],
    [K.devices - 8, { fx: 640, fy: HVIEW / 2, z: 1 }],
  ];
  let cam = keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t, c] = keys[i];
    const e = lerp(frame, t - 6, t + 26, 0, 1, easeInOut);
    cam = { fx: cam.fx + (c.fx - cam.fx) * e, fy: cam.fy + (c.fy - cam.fy) * e, z: cam.z + (c.z - cam.z) * e };
  }
  // projecteur : rectangle de la section commentée (px de page), le reste de la page s'assombrit
  const rects: [number, number[]][] = [
    [K.act, [52, 92, 1228, 632]], [K.services, [52, 664, 1228, 1036]], [K.real, [52, 1068, 1228, 1462]],
    [K.hours, [52, 1484, 1228, 1888]], [K.call, [52, 1912, 590, 2210]], [K.form, [600, 1912, 1228, 2366]],
  ];
  let rc = rects[0][1];
  for (let i = 1; i < rects.length; i++) {
    const e = lerp(frame, rects[i][0] - 6, rects[i][0] + 26, 0, 1, easeInOut);
    rc = rc.map((v, k) => v + (rects[i][1][k] - v) * e);
  }
  const spotO = inOut(frame, K.act - 6, K.devices - 12, 14, 12);
  const sc = K0 * cam.z;
  const fx = Math.min(Math.max(cam.fx, 640 / cam.z), 1280 - 640 / cam.z);
  const fy = Math.min(Math.max(cam.fy, HVIEW / cam.z / 2), JD.H - HVIEW / cam.z / 2);
  const tx = WIN.w / 2 - fx * sc, ty = VH / 2 - fy * sc;
  const hl = {
    head: inOut(frame, K.contact + 10, K.act - 4, 10, 8),
    map: inOut(frame, K.map, K.call - 6, 10, 10),
    call: inOut(frame, K.call, K.form - 2, 8, 10),
  };
  const press = inOut(frame, K.tap, K.tap + 10, 4, 8); // la caméra est posée à K.call + 26 ≈ K.tap + 3
  const formFill = lerp(frame, K.form + 8, K.form + 78, 0, 1);
  const sent = lerp(frame, K.form + 88, K.form + 90, 0, 1);
  const callPt = [tx + 182 * sc, ty + 2092 * sc];

  // repère de section
  const secs: [number, string, string][] = [[K.act, '01', 'Votre activité'], [K.services, '02', 'Vos services'], [K.real, '03', 'Vos réalisations'], [K.hours, '04', 'Horaires et accès'], [K.call, '05', 'Appel et message']];
  let si = -1; secs.forEach(([t], i) => { if (frame >= t - 4) si = i; });
  const flip = si >= 0 ? clamp((frame - (secs[si][0] - 4)) / 10) : 0;
  const badgeO = si >= 0 ? inOut(frame, K.act - 4, K.devices - 10, 10, 10) : 0;

  /* ---- fenêtre → appareils ---- */
  const toDev = lerp(frame, K.devices - 6, K.devices + 24, 0, 1, easeInOut);
  const devOut = lerp(frame, K.dist - 6, K.dist + 20, 0, 1, easeInOut);
  const lapP = spr(frame, K.devices + 4, { damping: 18, stiffness: 90 });
  const tabP = spr(frame, K.tab - 6, { damping: 16, stiffness: 110 });
  const phP = spr(frame, K.ph - 6, { damping: 16, stiffness: 110 });
  const glow = 0.15 + lerp(frame, K.impression, K.impression + 30, 0, 0.4) * (1 - lerp(frame, K.act, K.act + 30, 0, 0.3)) + lerp(frame, K.online, K.online + 30, 0, 0.45) * (1 - lerp(frame, ec, ec + 30, 0, 1));
  const winO = (frame >= K.load - 2 ? 1 : 0) * (1 - toDev);
  const demoO = inOut(frame, K.load + 30, K.dist - 6, 16, 12);

  const G = K.dist + 14; // cartes d'étapes vides
  const T = 262, Z = 68;
  return (
    <>
      <Background cam={{ y: -frame * 0.22, s: 1 + toDev * 0.04 }} glow={glow} />

      {/* fenêtre de navigateur : la visite */}
      {winO > 0.001 && (
        <div style={{ position: 'absolute', left: WIN.x, top: WIN.y, width: WIN.w, height: WIN.bar + VH * winOpen, borderRadius: 30, overflow: 'hidden', background: '#fff', opacity: winO,
          transform: `scale(${1 - toDev * 0.18}) translateY(${-toDev * 60}px)`, filter: toDev > 0 ? `blur(${toDev * 8}px)` : undefined, boxShadow: '0 50px 120px rgba(0,0,0,0.6), 0 0 0 1.5px rgba(8,123,255,0.35), 0 0 50px rgba(8,123,255,0.18)' }}>
          {/* barre du navigateur */}
          <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: WIN.bar, background: '#EEF1F5', display: 'flex', alignItems: 'center', gap: 10, padding: '0 20px', zIndex: 3 }}>
            {['#FF5F57', '#FEBC2E', '#28C840'].map((c) => <div key={c} style={{ width: 13, height: 13, borderRadius: 7, background: c }} />)}
            <div style={{ flex: 1, height: 32, borderRadius: 16, background: '#fff', marginLeft: 14, display: 'flex', alignItems: 'center', gap: 10, padding: '0 16px', fontFamily: TEXT, fontSize: 17, color: '#3C4350' }}>
              <ISearch size={16} color="#7A8290" /> Jardins Exemple
            </div>
            <div style={{ position: 'absolute', left: 0, bottom: 0, height: 3, width: `${loading * 100}%`, background: C.blue, opacity: 1 - lerp(frame, K.load + 54, K.load + 64, 0, 1) }} />
          </div>
          {/* page */}
          <div style={{ position: 'absolute', left: 0, top: WIN.bar, width: WIN.w, height: VH, overflow: 'hidden', background: J.sand }}>
            <div style={{ position: 'absolute', left: 0, top: 0, width: 1280, transformOrigin: '0 0', transform: `translate(${tx}px, ${ty}px) scale(${sc})`, opacity: pageO }}>
              <JardinsSite w={1280} hl={hl} call={press} form={formFill} sent={sent} />
            </div>
            {spotO > 0.001 && (
              <div style={{ position: 'absolute', left: tx + rc[0] * sc, top: ty + rc[1] * sc, width: (rc[2] - rc[0]) * sc, height: (rc[3] - rc[1]) * sc, borderRadius: 26 * sc,
                boxShadow: `0 0 0 3000px rgba(5,8,14,${0.62 * spotO}), 0 0 0 ${3 * spotO}px rgba(0,168,255,${0.9 * spotO}), 0 0 40px rgba(0,168,255,${0.45 * spotO})`, pointerEvents: 'none' }} />
            )}
            <Ripple at={K.tap + 2} x={callPt[0]} y={callPt[1]} r={60} color="#fff" />
            <Touch x={callPt[0]} y={callPt[1]} o={inOut(frame, K.tap - 18, K.tap + 24, 10, 10)} press={press} />
            {/* repère de section */}
            {si >= 0 && (
              <div style={{ position: 'absolute', left: 22, top: 20, height: 58, borderRadius: 29, padding: '0 24px 0 8px', display: 'flex', alignItems: 'center', gap: 14, background: 'rgba(10,14,20,0.88)', boxShadow: '0 10px 30px rgba(0,0,0,0.35)', opacity: badgeO, transform: `scaleY(${0.3 + 0.7 * flip})`, transformOrigin: 'left center' }}>
                <div style={{ width: 44, height: 44, borderRadius: 22, background: `linear-gradient(135deg, ${C.blue}, ${C.light})`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: TITLE, fontWeight: 800, fontSize: 19, color: '#fff' }}>{secs[si][1]}</div>
                <div style={{ fontFamily: TEXT, fontWeight: 700, fontSize: 24, color: '#fff' }}>{secs[si][2]}</div>
              </div>
            )}
          </div>
          <LightSweep at={K.impression} dur={60} strength={0.3} />
        </div>
      )}

      {/* carte de visite → barre de recherche → barre d'adresse */}
      {boxO > 0.001 && (
        <div style={{ position: 'absolute', left: boxX - (1 - cardIn) * 500, top: boxY, width: boxW, height: boxH, borderRadius: 36 - 6 * toWin, ...glass(0.7), opacity: boxO * (1 - lerp(frame, K.load + 14, K.load + 26, 0, 1)), transform: `rotate(${(1 - cardIn) * -10}deg)`, overflow: 'hidden' }}>
          <div style={{ opacity: 1 - clamp(morph * 2.5) }}><BizCard /></div>
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', gap: 22, padding: '0 38px', opacity: clamp(morph * 2 - 1) * (1 - toWin) }}>
            <ISearch size={44} color={C.light} stroke={2.4} />
            <div style={{ fontFamily: TEXT, fontWeight: 500, fontSize: 44, color: C.white }}>{typed}<span style={{ display: 'inline-block', width: 3, height: 46, marginLeft: 4, verticalAlign: -8, background: C.light, opacity: Math.floor(frame / 16) % 2 ? 1 : 0.2 }} /></div>
          </div>
        </div>
      )}

      {/* appareils : le même site sur chaque écran */}
      {toDev > 0.001 && devOut < 1 && (
        <>
          <Laptop x={540} y={760 + (1 - lapP) * 120} scale={0.82 * (0.9 + 0.1 * lapP)} rx={6} opacity={clamp(toDev * 1.5) * (1 - devOut)} blur={devOut * 10} sweepAt={K.lap - 4}>
            <JardinsSite w={1280} />
          </Laptop>
          <Tablet x={300 - (1 - tabP) * 200} y={1160} scale={0.62} ry={14} opacity={clamp(tabP * 1.5) * (1 - devOut)} blur={devOut * 10}>
            <JardinsSite w={768} />
          </Tablet>
          <Phone x={790 + (1 - phP) * 200} y={1170} scale={0.5} ry={-12} rx={4} opacity={clamp(phP * 1.5) * (1 - devOut)} blur={devOut * 10} screenBg={J.sand}>
            <JardinsSite w={390} />
          </Phone>
          <DevLabel cx={540} y={1032} at={K.lap} out={K.dist - 8} text="Ordinateur" />
          <DevLabel cx={300} y={1350} at={K.tab} out={K.dist - 6} text="Tablette" />
          <DevLabel cx={790} y={1412} at={K.ph} out={K.dist - 4} text="Téléphone" />
        </>
      )}

      {/* tout à distance : les étapes */}
      {frame >= G - 4 && frame < ec + 10 && (
        <div style={{ position: 'absolute', inset: 0, opacity: 1 - lerp(frame, ec - 14, ec + 6, 0, 1) }}>
          <TraceLine d="M 221 650 L 221 1220" start={K.talk + 6} dur={K.online - K.talk} width={5} />
          <Step y={575} ghost={G} n="01" at={K.talk} title="On en parle" sub="Par téléphone ou en visio" hl={inOut(frame, K.talk, K.maquette - 4, 10, 10)}
            icon={frame < K.visio ? <IPhone size={38} color="#fff" stroke={2.2} /> : <ICamera size={38} color="#fff" stroke={2.2} />} />
          <Step y={765} ghost={G + 7} n="02" at={K.maquette} title="Première maquette" sub="Préparée pour vous" hl={inOut(frame, K.maquette, K.valid - 4, 10, 10)}
            icon={<IPen size={36} color="#fff" stroke={2.2} />} badge={<Badge at={K.free}>Gratuite</Badge>} />
          <Step y={955} ghost={G + 14} n="03" at={K.valid} title="Vous validez" sub="Rien n'est publié sans votre accord" hl={inOut(frame, K.valid, K.online - 4, 10, 10)}
            icon={<ICheck size={40} color="#fff" stroke={2.8} />} />
          <Step y={1145} ghost={G + 21} n="04" at={K.online} title="Votre site est en ligne" sub="Sur ordinateur, tablette et téléphone" hl={inOut(frame, K.online, ec - 10, 10, 10)}
            icon={<ISparkle size={38} color="#fff" stroke={2.2} />} />
        </div>
      )}

      <Pill x={186} y={1240} size={34} at={K.surmesure} out={K.act - 10} icon={ISparkle} label="Sur mesure" side={-1} float={1} />
      <Pill x={186} y={1335} size={34} at={K.contact} out={K.act - 8} icon={IPhone} label="Facile à contacter" side={-1} float={2} />
      <DemoTag y={toDev > 0.5 ? 1462 : 1478} opacity={demoO} />

      {/* titres */}
      <Kinetic top={T} size={62} out={K.search - 6} words={[{ t: 'On vous recommande…', at: wf('s0.0') }, { t: 'et ensuite ?', at: wf('s0:que'), color: C.grey, br: true }]} />
      <Kinetic top={T} size={Z} out={K.load + 30} glow words={[{ t: 'Il vous cherche', at: wf('s1.0') }, { t: 'sur internet.', at: wf('s1:sur'), color: C.blue, br: true }]} />
      <Kinetic top={T} size={Z} out={wf('s3.0') - 6} glow words={[{ t: 'Votre première', at: wf('s2:votre') }, { t: 'impression.', at: K.impression, color: C.blue, br: true }]} />
      <Kinetic top={T} size={Z} out={K.act - 8} glow words={[{ t: 'Un site vitrine', at: wf('s3:sites') }, { t: 'sur mesure.', at: wf('s3:sur'), color: C.blue, br: true }]} />
      <Kinetic top={T} size={Z} out={K.services - 8} glow words={[{ t: 'Votre activité,', at: wf('s4.0') }, { t: "en un coup d'œil.", at: wf('s4:en'), color: C.blue, br: true }]} />
      <Kinetic top={T} size={Z} out={K.hours - 8} glow words={[{ t: 'Vos services,', at: wf('s5:services') }, { t: 'vos réalisations.', at: K.real, color: C.blue, br: true }]} />
      <Kinetic top={T} size={Z} out={K.call - 8} glow words={[{ t: 'Horaires, adresse,', at: wf('s6.0') }, { t: "plan d'accès.", at: K.map, color: C.blue, br: true }]} />
      <Kinetic top={T} size={Z} out={K.devices - 8} glow words={[{ t: "Un bouton d'appel,", at: wf('s7:bouton') }, { t: 'un formulaire.', at: K.form, color: C.blue, br: true }]} />
      <Kinetic top={T} size={Z} out={K.dist - 8} glow words={[{ t: 'Sur chaque', at: wf("s8:s'adapte") }, { t: 'écran.', at: wf('s8:ecran'), color: C.blue }]} />
      <Kinetic top={T} size={Z} out={K.valid - 8} glow words={[{ t: 'Tout se fait', at: wf('s9.0') }, { t: 'à distance.', at: wf('s9:distance'), color: C.blue, br: true }]} />
      <Kinetic top={T} size={Z} out={ec - 12} glow words={[{ t: 'Vous validez,', at: K.valid }, { t: "c'est en ligne.", at: K.online, color: C.blue, br: true }]} />

      <EndCard at={ec} />
    </>
  );
};

export const X1: React.FC<{ safe?: boolean; cover?: string }> = ({ safe, cover }) => (
  <Shell tl={tlData as unknown as Timeline} safe={safe} cover={cover}><Scene /></Shell>
);
