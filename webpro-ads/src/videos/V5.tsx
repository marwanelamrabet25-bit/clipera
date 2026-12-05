import React from 'react';
import { useCurrentFrame } from 'remotion';
import tlData from '../../data/timeline/v5.json';
import { Shell } from '../components/Shell';
import { Background } from '../components/Background';
import { Kinetic, Label } from '../components/Kinetic';
import { LogoReveal } from '../components/Logo';
import { EndCard } from '../components/EndCard';
import { FRANCE, CORSE, DOUBS, TOWNS, proj, pathOf, arcPath, TownDot, View } from '../components/DoubsMap';
import { IPhone, IMail, IMsg, ILaptop, ICal, IUsers } from '../components/Icons';
import { useTL, Timeline, useOnScreen } from '../lib/timeline';
import { spr, lerp, inOut, easeInOut, clamp } from '../lib/anim';
import { C, TEXT, TITLE } from '../theme';

const V_FR: View = { lon: 2.6, lat: 46.65, k: 86, cx: 540, cy: 790 };
const V_DB: View = { lon: 6.42, lat: 47.1, k: 820, cx: 530, cy: 820 };
const FAR = { lon: -4.2, lat: 48.35 };

const Scene: React.FC = () => {
  const frame = useCurrentFrame();
  const { wf, cf, f, tl } = useTL();
  const ec = f(tl.endcard);
  // vue : France → Doubs (zoom exponentiel)
  const z = lerp(frame, cf('zoom'), cf('zoom') + 70, 0, 1, easeInOut);
  const view: View = { lon: V_FR.lon + (V_DB.lon - V_FR.lon) * z, lat: V_FR.lat + (V_DB.lat - V_FR.lat) * z, k: V_FR.k * Math.pow(V_DB.k / V_FR.k, z), cy: V_FR.cy + (V_DB.cy - V_FR.cy) * z, cx: V_FR.cx + (V_DB.cx - V_FR.cx) * z };
  const remote = inOut(frame, cf('remote'), cf('meet') - 4, 26, 26);
  const leave = lerp(frame, cf('agency') - 10, cf('agency') + 30, 0, 1, easeInOut);
  const mapO = (1 - remote) * (1 - leave);
  const mapShift = remote * -60 - leave * 40;
  const vv = { ...view, cy: view.cy + mapShift };
  const frDraw = lerp(frame, cf('france') + 2, cf('france') + 70, 0, 1, easeInOut);
  const frFade = lerp(frame, cf('zoom') + 10, cf('zoom') + 60, 1, 0.12);
  const dbDraw = lerp(frame, cf('zoom') + 30, cf('zoom') + 90, 0, 1, easeInOut);
  const doubsGlow = inOut(frame, cf('doubs'), cf('remote'), 20, 30);
  const P = (t: { lon: number; lat: number }) => proj(t.lon, t.lat, vv);
  const pf = P(TOWNS.pierrefontaine);
  const far = P(FAR);
  const farP = lerp(frame, cf('far'), cf('far') + 40, 0, 1, easeInOut) * (1 - z);
  const pinP = spr(frame, cf('pin'), { damping: 10, stiffness: 160 });
  const pinPulse = ((frame - cf('pin')) % 70) / 70;
  const townsAt: [keyof typeof TOWNS, number, 'l' | 'r'][] = [
    ['valdahon', cf('haut'), 'l'], ['maiche', cf('haut') + 6, 'r'], ['morteau', cf('haut') + 12, 'r'], ['pontarlier', cf('haut') + 18, 'r'], ['besancon', cf('besancon'), 'l'],
  ];
  const meetP = inOut(frame, cf('meet'), cf('agency') - 10, 26, 20);
  const orbit = (frame - cf('remote')) / 160;
  useOnScreen('Artisans Commerçants Indépendants', cf('trades'), wf('s2:tout') - 10);
  useOnScreen('Pierrefontaine-les-Varans', cf('name'), cf('remote'));
  return (
    <>
      <Background cam={{ y: -frame * 0.2, s: 1 + z * 0.06 }} glow={doubsGlow * 0.6} />
      {/* carte */}
      <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0, opacity: mapO, filter: remote > 0.01 ? `blur(${remote * 4}px)` : undefined }}>
        <defs><linearGradient id="dbf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="rgba(8,123,255,0.30)" /><stop offset="1" stopColor="rgba(0,168,255,0.12)" /></linearGradient></defs>
        <path d={pathOf(FRANCE, vv)} fill="rgba(8,123,255,0.05)" stroke={C.light} strokeOpacity={0.75 * frFade} strokeWidth={2.5} pathLength={1} strokeDasharray={`${frDraw} 1`} style={{ filter: 'drop-shadow(0 0 6px rgba(0,168,255,0.6))' }} opacity={frFade} />
        <path d={pathOf(CORSE, vv)} fill="none" stroke={C.light} strokeOpacity={0.6 * frDraw * frFade} strokeWidth={2} />
        <path d={pathOf(DOUBS, vv)} fill="url(#dbf)" fillOpacity={dbDraw * (0.6 + doubsGlow * 0.8)} stroke={C.blue} strokeWidth={4} pathLength={1} strokeDasharray={`${Math.max(dbDraw, z < 0.05 ? 1 : 0)} 1`} style={{ filter: `drop-shadow(0 0 ${8 + doubsGlow * 18}px rgba(8,123,255,0.9))` }} opacity={z < 0.05 ? frDraw : 1} />
        {/* « à l'autre bout de la France » */}
        {farP > 0 && <>
          <path d={arcPath(far, pf, -0.25)} fill="none" stroke="rgba(247,249,252,0.6)" strokeWidth={3} strokeDasharray="10 12" pathLength={undefined} style={{ opacity: farP }} />
          <circle cx={far[0]} cy={far[1]} r={10} fill="rgba(247,249,252,0.8)" opacity={farP} />
        </>}
        {/* arcs depuis Pierrefontaine */}
        {townsAt.map(([k, at], i) => {
          const p = lerp(frame, at, at + 30, 0, 1, easeInOut);
          if (p <= 0) return null;
          const t = P(TOWNS[k]);
          return <path key={i} d={arcPath(pf, t, 0.22)} fill="none" stroke={C.light} strokeWidth={3} pathLength={1} strokeDasharray={`${p} 1`} strokeLinecap="round" style={{ filter: 'drop-shadow(0 0 6px rgba(0,168,255,0.8))' }} />;
        })}
        {/* se rencontrer : deux points qui se rejoignent */}
        {meetP > 0 && (() => {
          const a = pf, b = P(TOWNS.morteau);
          const m = lerp(frame, cf('meet') + 10, cf('rencontre') + 10, 0, 1, easeInOut);
          const bx = b[0] + (a[0] - b[0]) * m * 0.5, by = b[1] + (a[1] - b[1]) * m * 0.5;
          const ax = a[0] + (b[0] - a[0]) * m * 0.5, ay = a[1] + (b[1] - a[1]) * m * 0.5;
          return <g opacity={meetP}><line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="rgba(247,249,252,0.5)" strokeDasharray="8 10" strokeWidth={3} />
            <circle cx={ax} cy={ay} r={14} fill={C.blue} stroke="#fff" strokeWidth={3} /><circle cx={bx} cy={by} r={14} fill={C.white} /></g>;
        })()}
      </svg>
      {/* villes */}
      <div style={{ position: 'absolute', inset: 0, opacity: mapO }}>
        {townsAt.map(([k, at, side], i) => { const [x, y] = P(TOWNS[k]); return <TownDot key={i} x={x} y={y} label={TOWNS[k].name} p={spr(frame, at, { damping: 13, stiffness: 150 })} side={side} />; })}
        {frame >= cf('pin') - 2 && (
          <div style={{ position: 'absolute', left: pf[0], top: pf[1] }}>
            <div style={{ position: 'absolute', left: -40, top: -40, width: 80, height: 80, borderRadius: '50%', border: `3px solid ${C.light}`, transform: `scale(${0.3 + pinPulse * 1.4})`, opacity: (1 - pinPulse) * 0.8 }} />
            <svg width={64} height={84} viewBox="0 0 24 32" style={{ position: 'absolute', left: -32, top: -84 + (1 - pinP) * -120, opacity: clamp(pinP * 2), filter: 'drop-shadow(0 8px 14px rgba(0,0,0,0.6)) drop-shadow(0 0 14px rgba(8,123,255,0.8))' }}>
              <path d="M12 0C5.4 0 0 5.4 0 12c0 9 12 20 12 20s12-11 12-20C24 5.4 18.6 0 12 0z" fill={C.blue} /><circle cx="12" cy="12" r="5" fill="#fff" />
            </svg>
            {frame >= cf('name') - 2 && (() => { const p = spr(frame, cf('name'), { damping: 15, stiffness: 140 }); return (
              <div style={{ position: 'absolute', left: -300, width: 600, top: -150, textAlign: 'center', fontFamily: TITLE, fontWeight: 800, fontSize: 36, color: C.white, textShadow: '0 2px 16px rgba(0,0,0,0.9)', opacity: clamp(p * 1.5) * (1 - meetP * 0.6), transform: `translateY(${(1 - p) * 16}px)` }}>Pierrefontaine-les-Varans</div>
            ); })()}
          </div>
        )}
        <div style={{ position: 'absolute', left: 150, width: 780, top: 1170, textAlign: 'center', fontFamily: TEXT, fontWeight: 500, fontSize: 24, letterSpacing: 1.5, color: 'rgba(247,249,252,0.5)', opacity: dbDraw }}>Schéma indicatif</div>
      </div>

      {/* titres */}
      <Kinetic top={262} size={66} letter={-1.8} lineHeight={1.06} out={cf('zoom') + 10} words={[{ t: "À l'autre bout", at: wf('s0:a') }, { t: 'de la France ?', at: wf('s0:de'), br: true, color: C.blue }]} />
      <Kinetic top={262} size={70} letter={-2} out={cf('trades') - 8} words={[{ t: "C'est", at: wf("s1:c'est") }, { t: 'ici.', at: wf('s1:ici'), color: C.blue }]} glow />
      {frame >= cf('trades') - 2 && frame < cf('remote') + 10 && (
        <div style={{ position: 'absolute', top: 290, left: 150, width: 780, textAlign: 'center', opacity: inOut(frame, cf('trades'), wf('s2:tout') - 10, 10, 12) }}>
          <Label style={{ fontSize: 30, letterSpacing: 3 }}>
            {[['Artisans', wf('s2.0')], ['Commerçants', wf('s2.1')], ['Indépendants', wf('s2.2')]].map(([t, at], i) => <span key={i} style={{ opacity: clamp((frame - (at as number) + 4) / 10) }}>{i ? ' · ' : ''}{t as string}</span>)}
          </Label>
        </div>
      )}
      <Kinetic top={262} size={70} letter={-2} out={cf('remote') - 10} words={[{ t: 'Tout', at: wf('s2:tout') }, { t: 'le Doubs', at: wf('s2:le'), color: C.blue }]} glow />

      {/* site à distance : orbite téléphone / e-mail / messages */}
      {remote > 0 && (
        <div style={{ position: 'absolute', inset: 0, opacity: remote }}>
          <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
            <circle cx={540} cy={800} r={240} fill="none" stroke="rgba(8,123,255,0.45)" strokeWidth={2} strokeDasharray="6 12" />
          </svg>
          <div style={{ position: 'absolute', left: 540 - 110, top: 800 - 110, width: 220, height: 220, borderRadius: 60, background: `linear-gradient(135deg, ${C.blue}, ${C.light})`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 80px rgba(8,123,255,0.55)', transform: `scale(${0.85 + 0.15 * remote})` }}>
            <ILaptop size={120} color="#fff" stroke={1.6} />
          </div>
          {[{ I: IPhone, t: 'Téléphone' }, { I: IMail, t: 'E-mail' }, { I: IMsg, t: 'Messages' }].map(({ I, t }, i) => {
            const a = orbit + (i * Math.PI * 2) / 3 - Math.PI / 2;
            const x = 540 + Math.cos(a) * 240, y = 800 + Math.sin(a) * 240;
            const p = spr(frame, cf('remote') + 10 + i * 8, { damping: 14, stiffness: 140 });
            return (
              <div key={i} style={{ position: 'absolute', left: x - 70, top: y - 70, width: 140, height: 140, borderRadius: 70, background: 'rgba(14,18,26,0.95)', border: `2px solid ${C.blue}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6, transform: `scale(${p})`, boxShadow: '0 20px 40px rgba(0,0,0,0.5)' }}>
                <I size={46} color={C.light} stroke={1.8} />
                <div style={{ fontFamily: TEXT, fontWeight: 600, fontSize: 19, color: C.white }}>{t}</div>
              </div>
            );
          })}
        </div>
      )}
      <Kinetic top={262} size={70} letter={-2} out={cf('meet') - 8} words={[{ t: 'Votre site :', at: wf('s3.0') }, { t: 'à distance.', at: cf('distance'), color: C.blue, br: true }]} />
      {/* rencontre possible */}
      <Kinetic top={262} size={66} letter={-1.8} lineHeight={1.06} out={cf('agency') - 10} words={[{ t: 'Réseaux sociaux :', at: wf('s4.0') }, { t: 'on peut se', at: wf('s4:on'), br: true }, { t: 'rencontrer.', at: wf('s4:rencontrer'), color: C.blue }]} />
      {frame >= cf('rencontre') - 4 && frame < cf('agency') + 10 && (() => { const p = spr(frame, cf('rencontre'), { damping: 13, stiffness: 150 }); return (
        <div style={{ position: 'absolute', left: 540 - 320, width: 640, top: 1050, height: 84, borderRadius: 42, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14, background: 'rgba(14,18,26,0.92)', border: `1.5px solid ${C.blue}`, opacity: clamp(p * 1.5) * meetP, transform: `scale(${0.8 + 0.2 * p})`, fontFamily: TEXT, fontWeight: 600, fontSize: 30, color: C.white }}>
          <ICal size={34} color={C.light} /> Rendez-vous selon vos besoins
        </div>
      ); })()}

      {/* agence : logo puis écran de fin */}
      <LogoReveal at={cf('agency')} cy={545} width={760} />
      <Kinetic top={760} size={60} letter={-1.5} lineHeight={1.1} out={ec - 12} words={[
        { t: 'Les professionnels', at: wf('s5:professionnels') }, { t: 'du Doubs', at: wf('s5:du'), br: true, color: C.blue },
        { t: 'et leur', at: wf('s5:leur'), br: true }, { t: 'développement digital.', at: wf('s5:developpement'), br: true },
      ]} />
      <EndCard at={ec} logo={false} />
    </>
  );
};

export const V5: React.FC<{ safe?: boolean; cover?: string }> = ({ safe, cover }) => (
  <Shell tl={tlData as unknown as Timeline} safe={safe} cover={cover}><Scene /></Shell>
);
