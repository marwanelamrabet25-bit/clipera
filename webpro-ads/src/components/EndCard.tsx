import React from 'react';
import { useCurrentFrame } from 'remotion';
import { C, TITLE, TEXT } from '../theme';
import { LogoReveal } from './Logo';
import { Kinetic } from './Kinetic';
import { spr, lerp, clamp } from '../lib/anim';
import { IPhone, IMail } from './Icons';

/** Écran de fin commun : logo, slogan, services, bouton téléphone, e-mail. `at` = frame de début. */
/** `slogan` : frames d'apparition des 6 mots du slogan (pour les caler sur la voix), sinon cadence par défaut. */
export const EndCard: React.FC<{ at: number; logo?: boolean; slogan?: number[] }> = ({ at, logo = true, slogan }) => {
  const frame = useCurrentFrame();
  if (frame < at) return null;
  const r = (d: number) => spr(frame, at + d, { damping: 17, stiffness: 130 });
  const pulse = 0.5 + 0.5 * Math.sin((frame - at) / 9);
  const btn = r(58);
  const ring = lerp(frame, at + 75, at + 115, 0, 1);
  const sl = slogan ?? [30, 33, 36, 39, 44, 47].map((d) => at + d);
  return (
    <>
      {logo && <LogoReveal at={at} cy={545} width={760} />}
      <Kinetic top={735} size={60} letter={-1.5} lineHeight={1.12} words={[
        { t: 'Votre', at: sl[0] }, { t: 'présence', at: sl[1] }, { t: 'en', at: sl[2] }, { t: 'ligne,', at: sl[3] },
        { t: 'notre', at: sl[4], br: true, color: C.blue }, { t: 'métier.', at: sl[5], color: C.blue },
      ]} />
      <div style={{ position: 'absolute', left: 150, width: 780, top: 905, textAlign: 'center', fontFamily: TEXT, fontWeight: 600, fontSize: 31, letterSpacing: 0.3, color: C.grey, opacity: r(50), transform: `translateY(${(1 - r(50)) * 20}px)` }}>
        Sites internet <span style={{ color: C.blue }}>·</span> Réseaux sociaux <span style={{ color: C.blue }}>·</span> Doubs (25)
      </div>
      {/* bouton téléphone */}
      <div style={{ position: 'absolute', left: 540 - 320, width: 640, top: 1000, height: 116, transform: `scale(${0.85 + 0.15 * btn})`, opacity: clamp(btn * 1.5) }}>
        <div style={{ position: 'absolute', inset: -6, borderRadius: 70, border: `2px solid ${C.light}`, opacity: (1 - ring) * 0.7 * (ring > 0 ? 1 : 0), transform: `scale(${1 + ring * 0.12})` }} />
        <div style={{ position: 'absolute', inset: 0, borderRadius: 64, background: `linear-gradient(135deg, ${C.blue} 0%, ${C.light} 100%)`, boxShadow: `0 18px 50px rgba(8,123,255,${0.35 + pulse * 0.2}), inset 0 1px 0 rgba(255,255,255,0.35)`, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 22 }}>
          <IPhone size={46} color="#fff" stroke={2.2} />
          <span style={{ fontFamily: TITLE, fontWeight: 800, fontSize: 54, color: '#fff', letterSpacing: 1 }}>07 68 35 50 56</span>
        </div>
      </div>
      <div style={{ position: 'absolute', left: 150, width: 780, top: 1150, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 16, fontFamily: TEXT, fontWeight: 500, fontSize: 36, color: C.white, opacity: r(68) * 0.92, transform: `translateY(${(1 - r(68)) * 18}px)` }}>
        <IMail size={36} color={C.light} stroke={2} /> webproagency25@gmail.com
      </div>
    </>
  );
};
