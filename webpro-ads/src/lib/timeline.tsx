import React, { createContext, useContext, useId, useRef } from 'react';
import { useCurrentFrame } from 'remotion';

export type Word = { t: string; s: number; e: number; i: number };
export type Sentence = { text: string; start: number; end: number; words: Word[] };
export type Timeline = {
  id: string; fps: number; duration: number; durationInFrames: number; endcard: number;
  sentences: Sentence[]; cues: Record<string, { t: number; sfx?: string; gain?: number }>;
};

const Ctx = createContext<Timeline | null>(null);
export const TimelineProvider: React.FC<{ tl: Timeline; children: React.ReactNode }> = ({ tl, children }) => (
  <Ctx.Provider value={tl}>{children}</Ctx.Provider>
);

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function useTL() {
  const tl = useContext(Ctx)!;
  const fps = tl.fps;
  const f = (sec: number) => Math.round(sec * fps);
  /** repère « s3:mobile » / « s3.0 » / « s3.-1 » → secondes (début du mot, ou fin si edge='end') */
  const word = (anchor: string, edge: 'start' | 'end' = 'start') => {
    const m = anchor.match(/^s(\d+)([.:])(.+)$/)!;
    const s = tl.sentences[+m[1]];
    let w: Word;
    if (m[2] === '.') { const k = +m[3]; w = s.words[k < 0 ? s.words.length + k : k]; }
    else w = s.words.find((x) => norm(x.t).startsWith(norm(m[3])))!;
    if (!w) throw new Error('repère introuvable ' + anchor);
    return edge === 'end' ? w.e : w.s;
  };
  const cue = (id: string) => {
    const c = tl.cues[id];
    if (!c) throw new Error('cue manquant ' + id);
    return c.t;
  };
  return { tl, fps, f, word, cue, wf: (a: string, e?: 'start' | 'end') => f(word(a, e)), cf: (id: string) => f(cue(id)) };
}

export function useT() {
  const frame = useCurrentFrame();
  const { fps } = useTL();
  return frame / fps;
}

/**
 * Registre des textes affichés en grand à l'écran (titres cinétiques, étiquettes).
 * Les sous-titres le consultent pour ne pas répéter ce qui est déjà écrit.
 * Chaque entrée : mots normalisés + fenêtre [from, to] en images.
 */
export type OnScreenEntry = { words: string[]; from: number; to: number };
const ScreenCtx = createContext<Map<string, OnScreenEntry> | null>(null);
export const OnScreenProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const reg = useRef(new Map<string, OnScreenEntry>());
  return <ScreenCtx.Provider value={reg.current}>{children}</ScreenCtx.Provider>;
};
export const normWords = (s: string) =>
  norm(s).replace(/[’']/g, ' ').replace(/[^a-z0-9\s-]/g, ' ').split(/\s+/).filter((w) => w.length > 0);
export function useOnScreen(text: string, from: number, to: number) {
  const id = useId();
  const reg = useContext(ScreenCtx);
  if (reg) reg.set(id, { words: normWords(text), from, to });
}
export function useOnScreenRegistry() {
  return useContext(ScreenCtx);
}

/** Vrai pendant le rendu d'une couverture : les titres animés et mentions de la scène s'effacent au profit de la couverture. */
export const CoverCtx = React.createContext(false);
