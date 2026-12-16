import React, { useEffect, useState } from 'react';
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame } from 'remotion';
import { Timeline, TimelineProvider, OnScreenProvider, CoverCtx } from '../lib/timeline';
import { Captions } from './Captions';
import { Grain } from './Background';
import { SAFE, C, TITLE, TEXT } from '../theme';
import { Img, staticFile } from 'remotion';

/** Attend le chargement des polices avant de rendre la moindre image. */
const useFonts = () => {
  const [h] = useState(() => delayRender('fonts'));
  useEffect(() => {
    Promise.all([
      document.fonts.load("800 100px 'Montserrat'"), document.fonts.load("700 100px 'Montserrat'"),
      document.fonts.load("400 40px 'Inter'"), document.fonts.load("500 40px 'Inter'"), document.fonts.load("600 40px 'Inter'"), document.fonts.load("700 40px 'Inter'"),
    ]).then(() => continueRender(h));
  }, [h]);
};

export const SafeOverlay: React.FC = () => (
  <AbsoluteFill style={{ pointerEvents: 'none' }}>
    <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: SAFE.top, background: 'rgba(255,0,60,0.28)' }} />
    <div style={{ position: 'absolute', left: 0, right: 0, top: SAFE.bottom, bottom: 0, background: 'rgba(255,0,60,0.28)' }} />
    <div style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: 150, background: 'rgba(255,0,60,0.28)' }} />
  </AbsoluteFill>
);

/** Couverture : image clé sans sous-titres, titre d'accroche et logo. */
export const CoverOverlay: React.FC<{ title: string }> = ({ title }) => {
  const [a, b, flags = ''] = title.split('|');
  const flag = flags.split(',').includes('demo') ? 'demo' : '';
  const size = Math.min(92, 780 / (Math.max(a.length, (b || '').length) * 0.6));
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #050608 0%, #050608 21%, rgba(5,6,8,0) 30%, rgba(5,6,8,0) 62%, rgba(5,6,8,0.92) 80%)' }} />
      <div style={{ position: 'absolute', left: 150, width: 780, top: 270, textAlign: 'center', fontFamily: TITLE, fontWeight: 800, fontSize: size, lineHeight: 1.02, letterSpacing: -3, color: C.white, textShadow: '0 6px 40px rgba(0,0,0,0.7)' }}>
        {a}{b && <><br /><span style={{ color: C.blue, textShadow: '0 0 40px rgba(8,123,255,0.55)' }}>{b}</span></>}
      </div>
      {flag === 'demo' && <div style={{ position: 'absolute', left: 150, width: 780, top: 1298, textAlign: 'center', fontFamily: TEXT, fontWeight: 500, fontSize: 24, letterSpacing: 1.5, color: 'rgba(247,249,252,0.6)' }}>Maquette de démonstration</div>}
      <Img src={staticFile('logo.png')} style={{ position: 'absolute', left: 540 - 260, top: 1330, width: 520 }} />
      <div style={{ position: 'absolute', left: 150, width: 780, top: 1470, textAlign: 'center', fontFamily: TEXT, fontWeight: 600, fontSize: 30, letterSpacing: 2, color: 'rgba(247,249,252,0.75)' }}>Sites internet · Réseaux sociaux · Doubs (25)</div>
    </AbsoluteFill>
  );
};

export const Shell: React.FC<{ tl: Timeline; children: React.ReactNode; safe?: boolean; captions?: boolean; cover?: string }> = ({ tl, children, safe, captions = false, cover }) => {
  useFonts();
  return (
    <TimelineProvider tl={tl}><OnScreenProvider>
      <AbsoluteFill style={{ background: '#050608', overflow: 'hidden' }}>
        <CoverCtx.Provider value={!!cover}>
          {cover && cover.split('|')[2]?.split(',').includes('fit')
            ? <AbsoluteFill style={{ transform: 'scale(0.78)', transformOrigin: '540px 740px' }}>{children}</AbsoluteFill>
            : children}
        </CoverCtx.Provider>
        {captions && !cover && <Captions />}
        {cover && <CoverOverlay title={cover} />}
        <Grain />
        {safe && <SafeOverlay />}
      </AbsoluteFill>
    </OnScreenProvider></TimelineProvider>
  );
};
