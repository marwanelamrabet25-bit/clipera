import React, { useMemo } from 'react';
import { useCurrentFrame } from 'remotion';
import { useTL, Word, useOnScreenRegistry, normWords } from '../lib/timeline';
import { C, TEXT } from '../theme';
import { spr, lerp, clamp } from '../lib/anim';

type Tok = { t: string; s: number; e: number };
type Chunk = { toks: Tok[]; start: number; end: number };

const isPunct = (t: string) => /^[\W_]+$/.test(t);

/** Découpe chaque phrase en groupes courts (≤ 4 mots, coupure sur la ponctuation). */
function chunkify(sentences: { words: Word[] }[]): Chunk[] {
  const chunks: Chunk[] = [];
  for (const s of sentences) {
    const toks: Tok[] = [];
    for (const w of s.words) {
      if (isPunct(w.t) && toks.length) toks[toks.length - 1] = { ...toks[toks.length - 1], t: toks[toks.length - 1].t + ' ' + w.t };
      else toks.push({ t: w.t, s: w.s, e: w.e });
    }
    let cur: Tok[] = [];
    const flush = () => { if (cur.length) chunks.push({ toks: cur, start: cur[0].s, end: cur[cur.length - 1].e }); cur = []; };
    toks.forEach((tk, i) => {
      cur.push(tk);
      const len = cur.map((x) => x.t).join(' ').length;
      const punct = /[,…:?.!]$/.test(tk.t);
      const next = toks[i + 1];
      if ((punct && (cur.length >= 2 || len > 9)) || cur.length >= 4 || len > 19 || (next && len + 1 + next.t.length > 22)) flush();
    });
    flush();
  }
  // fusion des groupes d'un seul mot très court avec le suivant si possible
  return chunks;
}

/** Sous-titres incrustés mot par mot, mot prononcé surligné en bleu électrique. */
export const Captions: React.FC<{ y?: number; hideFrom?: number; size?: number }> = ({ y = 1395, size = 60 }) => {
  const frame = useCurrentFrame();
  const { tl, fps } = useTL();
  const reg = useOnScreenRegistry();
  const all = useMemo(() => chunkify(tl.sentences), [tl]);
  // Un groupe est masqué si au moins 60 % de ses mots sont déjà écrits en grand à l'écran à ce moment-là.
  const shown = (c: Chunk) => {
    if (!reg) return true;
    const mid = Math.round(((c.start + c.end) / 2) * fps);
    const onScreen = new Set<string>();
    reg.forEach((e) => { if (e.from - 6 <= mid && e.to >= mid) e.words.forEach((w) => onScreen.add(w)); });
    const ws = c.toks.flatMap((t) => normWords(t.t));
    if (!ws.length) return true;
    return ws.filter((w) => onScreen.has(w)).length / ws.length < 0.6;
  };
  const chunks = all;
  const t = frame / fps;
  // groupe actif : du début de son premier mot (−0,12 s) jusqu'au début du suivant
  let idx = -1;
  for (let i = 0; i < chunks.length; i++) if (t >= chunks[i].start - 0.12) idx = i;
  if (idx < 0) return null;
  const ch = chunks[idx];
  if (!shown(ch)) return null;
  const next = chunks[idx + 1];
  const holdEnd = next ? Math.min(next.start - 0.12, ch.end + 1.1) : ch.end + 1.2;
  if (t > holdEnd + 0.25) return null;
  const inF = Math.round((ch.start - 0.12) * fps);
  const outA = lerp(frame, Math.round(holdEnd * fps), Math.round((holdEnd + 0.2) * fps), 1, 0);
  return (
    <div style={{ position: 'absolute', zIndex: 20, left: 150, width: 780, top: y - 110, height: 220, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
      <div style={{ fontFamily: TEXT, fontWeight: 700, fontSize: size * Math.min(1, 22 / ch.toks.map((x) => x.t).join(' ').length), lineHeight: 1.18, letterSpacing: -0.5, color: C.white, opacity: outA }}>
        {ch.toks.map((w, i) => {
          const wf = Math.round(w.s * fps);
          const p = spr(frame, inF + i * 3, { damping: 18, stiffness: 170 });
          const active = t >= w.s - 0.02 && t < (ch.toks[i + 1]?.s ?? w.e + 0.25);
          const spoken = t >= w.s - 0.02;
          const pop = spr(frame, wf - 2, { damping: 12, stiffness: 260 });
          const scale = active ? 1 + 0.06 * clamp(pop) * (1 - clamp((frame - wf) / 18)) + 0.0 : 1;
          return (
            <span key={i} style={{
              display: 'inline-block', margin: '0 0.14em', transform: `translateY(${(1 - p) * 26}px) scale(${scale})`,
              opacity: (0.25 + 0.75 * p) * (spoken ? 1 : 0.5), filter: `blur(${(1 - p) * 5}px)`,
              color: active ? C.blue : C.white,
              textShadow: active ? '0 0 24px rgba(8,123,255,0.55), 0 2px 18px rgba(0,0,0,0.6)' : '0 2px 18px rgba(0,0,0,0.65)',
            }}>{w.t}</span>
          );
        })}
      </div>
    </div>
  );
};
