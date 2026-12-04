import React, { useEffect, useState } from 'react';
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame } from 'remotion';
import { Timeline, TimelineProvider } from '../lib/timeline';
import { Captions } from './Captions';
import { Grain } from './Background';
import { SAFE } from '../theme';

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

export const Shell: React.FC<{ tl: Timeline; children: React.ReactNode; safe?: boolean; captions?: boolean }> = ({ tl, children, safe, captions = true }) => {
  useFonts();
  return (
    <TimelineProvider tl={tl}>
      <AbsoluteFill style={{ background: '#050608', overflow: 'hidden' }}>
        {children}
        {captions && <Captions />}
        <Grain />
        {safe && <SafeOverlay />}
      </AbsoluteFill>
    </TimelineProvider>
  );
};
