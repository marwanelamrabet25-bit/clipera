import React from 'react';
import { useCurrentFrame } from 'remotion';
import tlData from '../../data/timeline/x2.json';
import { Shell } from '../components/Shell';
import { Background } from '../components/Background';
import { Kinetic } from '../components/Kinetic';
import { Phone, DemoTag } from '../components/Devices';
import { EndCard } from '../components/EndCard';
import { ProfileScreen, Ripple, Touch, glass } from '../components/Kit2';
import { Loaf, Croissant, Baguette } from '../components/Bakery';
import {
  ICal, IShare, IPhone, IMail, IBag, IBread, IClock, ICheck, IPlay, IImage, IBulb, IScissors, IMusic, ISend, ICamera, IUsers, IPin, IHeart, IFilm,
} from '../components/Icons';
import { useTL, Timeline } from '../lib/timeline';
import { spr, lerp, inOut, easeInOut, clamp, rnd } from '../lib/anim';
import { C, TEXT, TITLE } from '../theme';

/* Vidéo 2 (série 3) — « Vos réseaux, on s'en occupe » : un mois de travail pour une boulangerie fictive. */

const F = { cream: '#FBF4E8', crust: '#C9853F', dark: '#2B1A0F', brown: '#5A3A22', gold: '#E2A75A', sand: '#F1E2CA', sage: '#8FA37E' };
const X0 = 150, W = 780; // colonne de contenu (zone sûre)

/* ---------------- scène 1 : la liste de tâches ---------------- */
type Item = { at: number; icon: React.FC<any>; label: string };

const TodoRow: React.FC<{ y: number; o: number; icon: React.FC<any>; label: string; children?: React.ReactNode; dim?: number; check?: number; style?: React.CSSProperties }> = ({ y, o, icon: I, label, children, dim = 0, check = 0, style }) => (
  <div style={{ position: 'absolute', left: 24, right: 24, top: y, height: 98, borderRadius: 24, background: `rgba(255,255,255,${0.055 - dim * 0.03})`, border: '1px solid rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', gap: 22, padding: '0 26px', boxSizing: 'border-box', opacity: o, ...style }}>
    <div style={{ width: 42, height: 42, borderRadius: 21, flex: 'none', border: check > 0.5 ? 'none' : `2.5px solid rgba(247,249,252,${0.45 - dim * 0.25})`, background: check > 0.5 ? `linear-gradient(135deg, ${C.blue}, ${C.light})` : 'transparent', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${1 + Math.sin(Math.PI * clamp(check * 2)) * 0.25})` }}>
      {check > 0.5 && <ICheck size={26} color="#fff" stroke={3.2} />}
    </div>
    <I size={30} color={dim > 0.5 ? '#6B7280' : C.light} stroke={2} />
    <div style={{ flex: 1, fontFamily: TEXT, fontWeight: 600, fontSize: 31, color: dim > 0.5 ? '#7C8592' : C.white, whiteSpace: 'nowrap' }}>{label}</div>
    {children}
  </div>
);

const Tag: React.FC<{ s: number; bg: string; color?: string; icon?: React.FC<any>; children: React.ReactNode }> = ({ s, bg, color = '#fff', icon: I, children }) => (
  <div style={{ flex: 'none', height: 50, padding: '0 20px', borderRadius: 25, background: bg, display: 'flex', alignItems: 'center', gap: 9, fontFamily: TEXT, fontWeight: 700, fontSize: 23, color, transform: `scale(${0.5 + 0.5 * s})`, opacity: clamp(s * 2), whiteSpace: 'nowrap' }}>
    {I && <I size={22} color={color} stroke={2.4} />}{children}
  </div>
);

/* ---------------- rail des étapes 01 → 05 ---------------- */
const Rail: React.FC<{ steps: number[]; o: number }> = ({ steps, o }) => {
  const frame = useCurrentFrame();
  const prog = steps.reduce((a, s) => a + lerp(frame, s - 4, s + 14, 0, 1, easeInOut), 0); // 0..5
  const xs = [0, 1, 2, 3, 4].map((i) => X0 + 26 + i * ((W - 52) / 4));
  return (
    <div style={{ position: 'absolute', left: 0, top: 432, width: 1080, height: 60, opacity: o }}>
      <div style={{ position: 'absolute', left: xs[0], width: xs[4] - xs[0], top: 28, height: 4, borderRadius: 2, background: 'rgba(247,249,252,0.12)' }} />
      <div style={{ position: 'absolute', left: xs[0], width: (xs[4] - xs[0]) * clamp((prog - 1) / 4), top: 28, height: 4, borderRadius: 2, background: `linear-gradient(90deg, ${C.blue}, ${C.light})`, boxShadow: '0 0 14px rgba(0,168,255,0.6)' }} />
      {xs.map((x, i) => {
        const on = clamp(prog - i);
        const cur = on * (1 - clamp(prog - i - 1));
        return (
          <div key={i} style={{ position: 'absolute', left: x - 26, top: 4, width: 52, height: 52, borderRadius: 26, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: TITLE, fontWeight: 800, fontSize: 21, color: on > 0.5 ? '#fff' : 'rgba(247,249,252,0.5)', boxSizing: 'border-box',
            background: on > 0.5 ? `linear-gradient(135deg, ${C.blue}, ${C.light})` : '#10151D', border: on > 0.5 ? 'none' : '2px solid rgba(247,249,252,0.2)', transform: `scale(${1 + cur * 0.18})`, boxShadow: on > 0.5 ? `0 0 ${16 + cur * 24}px rgba(8,123,255,${0.35 + cur * 0.35})` : undefined }}>
            {`0${i + 1}`}
          </div>
        );
      })}
    </div>
  );
};

/* ---------------- étape 01 : la fiche de marque ---------------- */
const Chip: React.FC<{ s: number; children: React.ReactNode }> = ({ s, children }) => (
  <div style={{ height: 54, padding: '0 22px', borderRadius: 27, background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.12)', display: 'flex', alignItems: 'center', fontFamily: TEXT, fontWeight: 600, fontSize: 24, color: C.white, opacity: clamp(s * 1.8), transform: `translateY(${(1 - s) * 20}px) scale(${0.8 + 0.2 * s})`, whiteSpace: 'nowrap' }}>{children}</div>
);
const Skel: React.FC<{ w: number; o: number }> = ({ w, o }) => <div style={{ width: w, height: 54, borderRadius: 27, background: 'rgba(255,255,255,0.05)', opacity: o }} />;
const RowLabel: React.FC<{ children: React.ReactNode; on: number }> = ({ children, on }) => (
  <div style={{ fontFamily: TEXT, fontWeight: 700, fontSize: 20, letterSpacing: 2.5, textTransform: 'uppercase', color: on > 0.5 ? C.light : 'rgba(247,249,252,0.45)', marginBottom: 14 }}>{children}</div>
);

const BrandCard: React.FC<{ at: number; act: number; sty: number; show: number; out: number }> = ({ at, act, sty, show, out }) => {
  const frame = useCurrentFrame();
  if (frame < at - 2 || frame > out + 20) return null;
  const p = spr(frame, at, { damping: 17, stiffness: 120 });
  const o = lerp(frame, out, out + 16, 1, 0);
  const s = (t: number, k = 0) => (frame < t + k ? 0 : spr(frame, t + k, { damping: 13, stiffness: 160 }));
  const swatches = [F.crust, F.cream, F.brown, F.gold, F.sage];
  const shows: [React.ReactNode, string][] = [[<Loaf w={150} />, 'Le fournil'], [<Croissant w={150} />, 'Les viennoiseries'], [<Baguette w={170} />, 'Les nouveautés']];
  return (
    <div style={{ position: 'absolute', left: X0, top: 530, width: W, borderRadius: 38, ...glass(0.5), padding: '30px 34px', boxSizing: 'border-box', opacity: clamp(p * 1.5) * o,
      transform: `translateY(${(1 - p) * 60 - (1 - o) * 40}px) scale(${0.96 + 0.04 * p})`, filter: o < 1 ? `blur(${(1 - o) * 8}px)` : undefined }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 22, paddingBottom: 24, borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
        <div style={{ width: 84, height: 84, borderRadius: 42, background: F.crust, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 8px 24px rgba(201,133,63,0.4)' }}><IBread size={44} color={F.cream} stroke={2} /></div>
        <div style={{ flex: 1 }}>
          <div style={{ fontFamily: TITLE, fontWeight: 800, fontSize: 36, color: C.white, letterSpacing: -0.6 }}>Boulangerie Exemple</div>
          <div style={{ fontFamily: TEXT, fontWeight: 500, fontSize: 24, color: C.grey, marginTop: 4 }}>Artisan boulanger · Doubs</div>
        </div>
        <div style={{ height: 44, padding: '0 18px', borderRadius: 22, background: 'rgba(8,123,255,0.16)', display: 'flex', alignItems: 'center', fontFamily: TEXT, fontWeight: 700, fontSize: 19, color: C.light, letterSpacing: 0.5 }}>Fiche de marque</div>
      </div>
      <div style={{ marginTop: 26 }}>
        <RowLabel on={s(act)}>Votre activité</RowLabel>
        <div style={{ display: 'flex', gap: 14, height: 54 }}>
          {frame < act ? [210, 190, 180].map((w, i) => <Skel key={i} w={w} o={1} />) : ['Pain au levain', 'Viennoiseries', 'Pâtisseries'].map((t, i) => <Chip key={t} s={s(act, i * 6)}>{t}</Chip>)}
        </div>
      </div>
      <div style={{ marginTop: 28 }}>
        <RowLabel on={s(sty)}>Votre style</RowLabel>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, height: 64 }}>
          {swatches.map((c, i) => {
            const v = s(sty, i * 4);
            return <div key={i} style={{ width: 62, height: 62, borderRadius: 31, background: frame < sty ? 'rgba(255,255,255,0.05)' : c, border: '3px solid rgba(255,255,255,0.14)', boxSizing: 'border-box', transform: `scale(${frame < sty ? 1 : 0.4 + 0.6 * v})`, boxShadow: frame < sty ? undefined : '0 6px 16px rgba(0,0,0,0.35)' }} />;
          })}
          <div style={{ marginLeft: 12, fontFamily: TEXT, fontWeight: 600, fontSize: 25, color: C.white, opacity: clamp(s(sty, 18) * 1.5), whiteSpace: 'nowrap' }}>Chaleureux · Artisanal</div>
        </div>
      </div>
      <div style={{ marginTop: 28 }}>
        <RowLabel on={s(show)}>Ce que vous voulez montrer</RowLabel>
        <div style={{ display: 'flex', gap: 16 }}>
          {shows.map(([art, t], i) => {
            const v = s(show, i * 6);
            return (
              <div key={t} style={{ flex: 1 }}>
                <div style={{ height: 168, borderRadius: 22, background: frame < show ? 'rgba(255,255,255,0.05)' : `linear-gradient(160deg, ${F.cream}, ${F.sand})`, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', transform: `scale(${frame < show ? 1 : 0.8 + 0.2 * v})`, opacity: frame < show ? 1 : clamp(v * 1.6) }}>
                  {frame >= show && <div style={{ transform: `translateY(${(1 - v) * 30}px)` }}>{art}</div>}
                </div>
                <div style={{ fontFamily: TEXT, fontWeight: 600, fontSize: 21, color: C.white, marginTop: 10, textAlign: 'center', opacity: frame < show ? 0 : clamp(v * 1.5), whiteSpace: 'nowrap' }}>{t}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* ---------------- étapes 02 → 05 : le planning du mois ---------------- */
type Kind = 'post' | 'reel' | 'story';
const PLAN: { d: number; k: Kind }[] = [
  { d: 2, k: 'post' }, { d: 4, k: 'reel' }, { d: 6, k: 'story' },
  { d: 9, k: 'post' }, { d: 11, k: 'reel' }, { d: 13, k: 'post' },
  { d: 16, k: 'post' }, { d: 18, k: 'reel' }, { d: 20, k: 'story' },
  { d: 23, k: 'post' }, { d: 25, k: 'reel' }, { d: 27, k: 'post' },
  { d: 30, k: 'story' },
];
const week = (d: number) => Math.floor((d - 1) / 7);
type SlotState = { plan: number; made: number; ok: number; pub: number };

const KindArt: React.FC<{ k: Kind; d: number }> = ({ k, d }) => {
  if (k === 'reel') return (
    <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(circle at 50% 60%, #7A4A24, ${F.dark})`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <IPlay size={24} color="#fff" stroke={2.4} />
    </div>
  );
  if (k === 'story') return (
    <div style={{ position: 'absolute', inset: 0, background: F.brown, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ width: 38, height: 38, borderRadius: 19, border: `3px solid ${F.gold}`, background: F.crust }} />
    </div>
  );
  const alt = d % 2 === 0;
  return (
    <div style={{ position: 'absolute', inset: 0, background: alt ? F.cream : F.crust, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <IBread size={28} color={alt ? F.crust : F.cream} stroke={2} />
    </div>
  );
};

const Planning: React.FC<{ state: (i: number) => SlotState; o: number; y: number; scale: number; hlWeek?: number }> = ({ state, o, y, scale }) => {
  const pad = 26, gap = 8;
  const cell = (W - pad * 2 - gap * 6) / 7, ch = 84;
  return (
    <div style={{ position: 'absolute', left: X0, top: y, width: W, borderRadius: 38, ...glass(0.5), padding: pad, boxSizing: 'border-box', opacity: o, transform: `scale(${scale})`, transformOrigin: '50% 0' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 18 }}>
        <div style={{ width: 54, height: 54, borderRadius: 16, background: `linear-gradient(135deg, ${C.blue}, ${C.light})`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ICal size={30} color="#fff" stroke={2.2} /></div>
        <div style={{ flex: 1 }}>
          <div style={{ fontFamily: TITLE, fontWeight: 800, fontSize: 34, color: C.white, letterSpacing: -0.6 }}>Planning du mois</div>
          <div style={{ fontFamily: TEXT, fontWeight: 500, fontSize: 20, color: C.grey, marginTop: 2 }}>Boulangerie Exemple</div>
        </div>
        {([['post', 'Post'], ['reel', 'Reel'], ['story', 'Story']] as [Kind, string][]).map(([k, l]) => (
          <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 8, fontFamily: TEXT, fontWeight: 600, fontSize: 19, color: C.grey }}>
            <div style={{ width: 20, height: 20, borderRadius: k === 'story' ? 10 : 6, background: k === 'post' ? F.crust : k === 'reel' ? '#5B3A1F' : F.gold }} />{l}
          </div>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(7, ${cell}px)`, gap, fontFamily: TEXT, fontWeight: 600, fontSize: 18, color: 'rgba(247,249,252,0.45)', textAlign: 'center', marginBottom: 8 }}>
        {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, i) => <div key={i}>{d}</div>)}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(7, ${cell}px)`, gap }}>
        {Array.from({ length: 35 }).map((_, i) => {
          const day = i + 1;
          const valid = day <= 31;
          const pi = PLAN.findIndex((p) => p.d === day);
          const st = pi >= 0 ? state(pi) : null;
          return (
            <div key={i} style={{ height: ch, borderRadius: 14, background: valid ? 'rgba(255,255,255,0.035)' : 'transparent', border: valid ? '1px solid rgba(255,255,255,0.05)' : 'none', position: 'relative', boxSizing: 'border-box' }}>
              {valid && <div style={{ position: 'absolute', left: 8, top: 5, fontFamily: TEXT, fontWeight: 600, fontSize: 15, color: 'rgba(247,249,252,0.4)', zIndex: 2 }}>{day}</div>}
              {st && st.plan > 0 && (
                <div style={{ position: 'absolute', left: 5, right: 5, top: 24, bottom: 5, borderRadius: 10, border: `2px dashed rgba(0,168,255,${0.55 * (1 - st.made)})`, boxSizing: 'border-box', opacity: clamp(st.plan * 1.6), transform: `scale(${0.7 + 0.3 * st.plan})`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {st.made < 0.5 && (PLAN[pi].k === 'reel' ? <IFilm size={20} color="rgba(0,168,255,0.8)" /> : PLAN[pi].k === 'story' ? <IClock size={20} color="rgba(0,168,255,0.8)" /> : <IImage size={20} color="rgba(0,168,255,0.8)" />)}
                </div>
              )}
              {st && st.made > 0 && (
                <div style={{ position: 'absolute', left: 5, right: 5, top: 24, bottom: 5, borderRadius: 10, overflow: 'hidden', opacity: clamp(st.made * 1.6), transform: `scale(${0.6 + 0.4 * st.made})`,
                  boxShadow: st.pub > 0 ? `0 0 0 ${2.5 * st.pub}px ${C.light}, 0 0 ${18 * st.pub}px rgba(0,168,255,0.6)` : '0 4px 10px rgba(0,0,0,0.35)' }}>
                  <KindArt k={PLAN[pi].k} d={day} />
                </div>
              )}
              {st && st.ok > 0 && (
                <div style={{ position: 'absolute', right: -6, top: -6, width: 28, height: 28, borderRadius: 14, background: st.pub > 0.5 ? `linear-gradient(135deg, ${C.blue}, ${C.light})` : '#2FBF71', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${st.ok})`, boxShadow: '0 4px 10px rgba(0,0,0,0.4)', zIndex: 3 }}>
                  {st.pub > 0.5 ? <ISend size={15} color="#fff" stroke={2.6} /> : <ICheck size={17} color="#fff" stroke={3.2} />}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

/** Panneau de démonstration posé sous le planning. */
const Deck: React.FC<{ at: number; out: number; children: React.ReactNode; title: string; icon: React.FC<any> }> = ({ at, out, children, title, icon: I }) => {
  const frame = useCurrentFrame();
  if (frame < at - 2 || frame > out + 18) return null;
  const p = spr(frame, at, { damping: 17, stiffness: 130 });
  const o = lerp(frame, out, out + 14, 1, 0);
  return (
    <div style={{ position: 'absolute', left: X0, top: 1012, width: W, height: 440, borderRadius: 38, ...glass(0.75), padding: '24px 28px', boxSizing: 'border-box', opacity: clamp(p * 1.5) * o,
      transform: `translateY(${(1 - p) * 80 + (1 - o) * 30}px) scale(${0.95 + 0.05 * p})`, boxShadow: '0 30px 70px rgba(0,0,0,0.6), 0 0 40px rgba(8,123,255,0.25)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontFamily: TITLE, fontWeight: 800, fontSize: 28, color: C.white, marginBottom: 16 }}>
        <I size={28} color={C.light} stroke={2.2} />{title}
      </div>
      {children}
    </div>
  );
};

/** Étape 03 : un visuel se compose, puis prend les couleurs de la marque. */
const VisualMaker: React.FC<{ mk: number; col: number }> = ({ mk, col }) => {
  const frame = useCurrentFrame();
  const e = (k: number) => (frame < mk + k ? 0 : spr(frame, mk + k, { damping: 14, stiffness: 150 }));
  const c = lerp(frame, col, col + 22, 0, 1, easeInOut);
  const S = 330;
  const sw = [F.crust, F.cream, F.brown, F.gold, F.sage];
  return (
    <div style={{ display: 'flex', gap: 26 }}>
      <div style={{ width: S, height: S, borderRadius: 24, position: 'relative', overflow: 'hidden', flex: 'none', background: '#262B33', boxShadow: '0 16px 40px rgba(0,0,0,0.45)' }}>
        <div style={{ position: 'absolute', inset: 0, background: F.cream, opacity: c }} />
        <div style={{ position: 'absolute', left: 28, top: 30, fontFamily: TITLE, fontWeight: 800, fontSize: 44, lineHeight: 1, letterSpacing: -1, color: c > 0.5 ? F.brown : '#9AA1AC', opacity: clamp(e(0) * 1.6), transform: `translateY(${(1 - e(0)) * 20}px)` }}>Le pain<br />du jour</div>
        <div style={{ position: 'absolute', left: 40, top: 128, opacity: clamp(e(6) * 1.6), transform: `scale(${0.7 + 0.3 * e(6)})`, filter: c < 0.5 ? 'grayscale(1) brightness(0.8)' : undefined }}><Loaf w={250} /></div>
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 52, background: c > 0.02 ? `rgba(201,133,63,${c})` : '#323844', display: 'flex', alignItems: 'center', padding: '0 22px', gap: 10, fontFamily: TEXT, fontWeight: 700, fontSize: 19, color: c > 0.5 ? F.cream : '#9AA1AC', opacity: clamp(e(12) * 1.6) }}>
          <IBread size={20} color={c > 0.5 ? F.cream : '#9AA1AC'} stroke={2.2} /> Boulangerie Exemple
        </div>
      </div>
      <div style={{ flex: 1, paddingTop: 4 }}>
        <div style={{ fontFamily: TEXT, fontWeight: 700, fontSize: 19, letterSpacing: 2.5, textTransform: 'uppercase', color: col <= frame ? C.light : 'rgba(247,249,252,0.45)' }}>Vos couleurs</div>
        <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
          {sw.map((s, i) => { const v = frame < col ? 0 : spr(frame, col + i * 3, { damping: 12, stiffness: 180 }); return <div key={i} style={{ width: 50, height: 50, borderRadius: 25, background: frame < col ? 'rgba(255,255,255,0.06)' : s, border: '3px solid rgba(255,255,255,0.14)', boxSizing: 'border-box', transform: `scale(${frame < col ? 1 : 0.4 + 0.6 * v})` }} />; })}
        </div>
        <div style={{ display: 'flex', gap: 14, marginTop: 26 }}>
          {[0, 1].map((i) => {
            const v = frame < col + 14 + i * 8 ? 0 : spr(frame, col + 14 + i * 8, { damping: 14, stiffness: 150 });
            return (
              <div key={i} style={{ width: 158, height: 158, borderRadius: 18, overflow: 'hidden', position: 'relative', background: i ? F.brown : F.crust, opacity: clamp(v * 1.6), transform: `translateY(${(1 - v) * 30}px) scale(${0.8 + 0.2 * v})`, boxShadow: '0 10px 26px rgba(0,0,0,0.4)' }}>
                <div style={{ position: 'absolute', left: 14, top: 14, fontFamily: TITLE, fontWeight: 800, fontSize: 21, lineHeight: 1.05, color: F.cream }}>{i ? 'Sortie\ndu four' : 'Nouveau'}</div>
                <div style={{ position: 'absolute', left: 14, bottom: 12 }}>{i ? <Croissant w={130} /> : <Baguette w={136} />}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/** Étape 04 : le Reel — idée, montage, musique. */
const ReelMaker: React.FC<{ idea: number; cut: number; mus: number; start: number }> = ({ idea, cut, mus, start }) => {
  const frame = useCurrentFrame();
  const t = Math.max(0, frame - start) / 60;
  const v = (a: number, k = 0) => (frame < a + k ? 0 : spr(frame, a + k, { damping: 14, stiffness: 150 }));
  const head = lerp(frame, cut + 6, mus + 60, 0, 1, (x) => x);
  const blocks = [[0, 0.22, F.crust], [0.24, 0.43, F.gold], [0.45, 0.7, '#8A5A31'], [0.72, 1, F.crust]] as [number, number, string][];
  const TW = 360;
  const Track: React.FC<{ on: number; icon: React.FC<any>; label: string; children: React.ReactNode }> = ({ on, icon: I, label, children }) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14, height: 92 }}>
      <div style={{ width: 118, display: 'flex', alignItems: 'center', gap: 9, fontFamily: TEXT, fontWeight: 700, fontSize: 21, color: on > 0.5 ? C.white : 'rgba(247,249,252,0.4)' }}>
        <I size={22} color={on > 0.5 ? C.light : 'rgba(247,249,252,0.4)'} stroke={2.2} />{label}
      </div>
      <div style={{ position: 'relative', width: TW, height: 64, borderRadius: 14, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)', overflow: 'hidden' }}>{children}</div>
    </div>
  );
  return (
    <div style={{ display: 'flex', gap: 26 }}>
      {/* aperçu vertical */}
      <div style={{ width: 196, height: 348, borderRadius: 22, position: 'relative', overflow: 'hidden', flex: 'none', background: `radial-gradient(circle at 50% 62%, #8A5A31 0%, ${F.dark} 70%)`, boxShadow: '0 16px 40px rgba(0,0,0,0.45)', border: '2px solid rgba(255,255,255,0.08)' }}>
        <div style={{ position: 'absolute', left: 14, right: 14, top: 26, fontFamily: TITLE, fontWeight: 800, fontSize: 27, lineHeight: 1.02, color: '#fff', opacity: clamp(v(cut) * 1.5), transform: `translateY(${(1 - v(cut)) * 16}px)` }}>Sortie<br />du four</div>
        <div style={{ position: 'absolute', left: 14, top: 160, transform: `scale(${1 + 0.05 * Math.sin(t * 3)}) rotate(${Math.sin(t * 1.4) * 3}deg)`, opacity: clamp(v(idea) * 1.5) }}><Croissant w={168} /></div>
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ position: 'absolute', left: 60 + i * 34, top: 150 - ((t * 50 + i * 26) % 70), width: 14, height: 44, borderRadius: 8, background: 'rgba(255,255,255,0.2)', filter: 'blur(5px)', opacity: (1 - ((t * 50 + i * 26) % 70) / 70) * clamp(v(cut)) }} />
        ))}
        <div style={{ position: 'absolute', right: 12, top: 12 }}><IPlay size={20} color="#fff" stroke={2.4} /></div>
        <div style={{ position: 'absolute', left: 14, right: 14, bottom: 16, height: 4, borderRadius: 2, background: 'rgba(255,255,255,0.25)' }}>
          <div style={{ width: `${head * 100}%`, height: '100%', borderRadius: 2, background: '#fff' }} />
        </div>
      </div>
      <div style={{ flex: 1 }}>
        <Track on={v(idea)} icon={IBulb} label="Idée">
          <div style={{ display: 'flex', gap: 8, padding: 8, height: '100%', boxSizing: 'border-box' }}>
            {['Pétrir', 'Cuire', 'Servir'].map((s, i) => { const k = v(idea, i * 5); return <div key={s} style={{ flex: 1, borderRadius: 9, background: 'rgba(8,123,255,0.16)', border: '1px solid rgba(0,168,255,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: TEXT, fontWeight: 600, fontSize: 17, color: C.white, opacity: clamp(k * 1.6), transform: `scale(${0.7 + 0.3 * k})` }}>{`${i + 1}. ${s}`}</div>; })}
          </div>
        </Track>
        <Track on={v(cut)} icon={IScissors} label="Montage">
          {blocks.map(([a, b, c], i) => { const k = v(cut, i * 4); return <div key={i} style={{ position: 'absolute', left: a * TW + 6, width: (b - a) * TW - 8, top: 9, bottom: 9, borderRadius: 8, background: c, opacity: clamp(k * 1.6), transform: `translateY(${(1 - k) * -30}px)` }} />; })}
          {frame >= cut && <div style={{ position: 'absolute', left: head * TW, top: 0, bottom: 0, width: 3, background: '#fff', boxShadow: '0 0 10px #fff' }} />}
        </Track>
        <Track on={v(mus)} icon={IMusic} label="Musique">
          <div style={{ position: 'absolute', inset: '0 8px', display: 'flex', alignItems: 'center', gap: 4 }}>
            {Array.from({ length: 40 }).map((_, i) => { const k = clamp((frame - mus - i * 0.8) / 8); const h = 10 + 40 * Math.abs(Math.sin(i * 1.7) * 0.6 + Math.sin(i * 0.43 + t * 4) * 0.4); return <div key={i} style={{ flex: 1, height: h * k, borderRadius: 2, background: `linear-gradient(180deg, ${C.light}, ${C.blue})` }} />; })}
          </div>
        </Track>
      </div>
    </div>
  );
};

/** Étape 05 : demande de validation, puis publications. */
const Approve: React.FC<{ valid: number; pub: number }> = ({ valid, pub }) => {
  const frame = useCurrentFrame();
  const ok = frame >= valid + 6;
  const press = inOut(frame, valid, valid + 8, 3, 6);
  const notes: [string, React.FC<any>][] = [['Le pain du jour', IImage], ['Reel « Sortie du four »', IPlay], ['Story · Nouveautés', IClock]];
  return (
    <div style={{ position: 'relative' }}>
      <div style={{ height: 104, borderRadius: 24, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', gap: 18, padding: '0 20px 0 24px' }}>
        <ICal size={34} color={C.light} stroke={2} />
        <div style={{ flex: 1 }}>
          <div style={{ fontFamily: TEXT, fontWeight: 700, fontSize: 26, color: C.white }}>Planning du mois prêt</div>
          <div style={{ fontFamily: TEXT, fontWeight: 500, fontSize: 20, color: C.grey, marginTop: 3 }}>13 publications à valider</div>
        </div>
        <div style={{ height: 64, padding: '0 26px', borderRadius: 32, background: ok ? '#2FBF71' : `linear-gradient(135deg, ${C.blue}, ${C.light})`, display: 'flex', alignItems: 'center', gap: 10, fontFamily: TEXT, fontWeight: 800, fontSize: 24, color: '#fff', transform: `scale(${1 - press * 0.08})`, boxShadow: '0 8px 22px rgba(8,123,255,0.4)' }}>
          {ok ? <><ICheck size={24} color="#fff" stroke={3} /> Validé</> : 'Valider'}
        </div>
      </div>
      <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {notes.map(([t, I], i) => {
          const a = pub + i * 9;
          const v = frame < a ? 0 : spr(frame, a, { damping: 15, stiffness: 150 });
          return (
            <div key={t} style={{ height: 70, borderRadius: 20, background: 'rgba(30,34,42,0.97)', border: '1px solid rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', gap: 14, padding: '0 18px', opacity: clamp(v * 1.6), transform: `translateY(${(1 - v) * -40}px) scale(${0.9 + 0.1 * v})` }}>
              <div style={{ width: 42, height: 42, borderRadius: 12, background: `linear-gradient(135deg, ${C.blue}, ${C.light})`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ISend size={22} color="#fff" stroke={2.2} /></div>
              <div style={{ flex: 1, fontFamily: TEXT, fontWeight: 700, fontSize: 22, color: C.white, whiteSpace: 'nowrap' }}>Publié</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontFamily: TEXT, fontWeight: 500, fontSize: 21, color: C.grey, whiteSpace: 'nowrap' }}><I size={20} color={C.grey} />{t}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ---------------- rendez-vous ---------------- */
const Meet: React.FC<{ at: number; voix: number; meet: number; need: number; out: number }> = ({ at, voix, meet, need, out }) => {
  const frame = useCurrentFrame();
  if (frame < at - 2 || frame > out + 20) return null;
  const p = spr(frame, at, { damping: 17, stiffness: 120 });
  const o = lerp(frame, out, out + 16, 1, 0);
  const opts: [string, React.FC<any>][] = [['Téléphone', IPhone], ['Visio', ICamera], ['En personne', IUsers]];
  // curseur : apparaît sur « Téléphone » à voix, glisse sur « En personne » à meet
  const sel = lerp(frame, meet - 4, meet + 14, 0, 2, easeInOut);
  const selO = lerp(frame, voix, voix + 10, 0, 1);
  const segW = (W - 68 - 16) / 3;
  const loc = frame < meet + 8 ? 0 : spr(frame, meet + 8, { damping: 15, stiffness: 140 });
  const nd = frame < need ? 0 : spr(frame, need, { damping: 11, stiffness: 170 });
  return (
    <div style={{ position: 'absolute', left: X0, top: 560, width: W, borderRadius: 40, ...glass(0.6), padding: 34, boxSizing: 'border-box', opacity: clamp(p * 1.5) * o, transform: `translateY(${(1 - p) * 70}px) scale(${(0.95 + 0.05 * p) * (1 - (1 - o) * 0.06)})`, filter: o < 1 ? `blur(${(1 - o) * 8}px)` : undefined }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
        <div style={{ width: 84, height: 84, borderRadius: 26, background: `linear-gradient(135deg, ${C.blue}, ${C.light})`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 10px 30px rgba(8,123,255,0.45)' }}><ICal size={44} color="#fff" stroke={2} /></div>
        <div>
          <div style={{ fontFamily: TITLE, fontWeight: 800, fontSize: 40, color: C.white, letterSpacing: -0.8 }}>Rendez-vous</div>
          <div style={{ fontFamily: TEXT, fontWeight: 500, fontSize: 24, color: C.grey, marginTop: 4 }}>Vos réseaux sociaux, avec WebPro Agency</div>
        </div>
      </div>
      <div style={{ marginTop: 34, fontFamily: TEXT, fontWeight: 700, fontSize: 20, letterSpacing: 2.5, textTransform: 'uppercase', color: 'rgba(247,249,252,0.5)' }}>Comment échanger ?</div>
      <div style={{ marginTop: 14, position: 'relative', height: 96, borderRadius: 28, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', padding: 8, boxSizing: 'border-box', display: 'flex' }}>
        <div style={{ position: 'absolute', left: 8 + sel * segW, top: 8, width: segW, height: 78, borderRadius: 22, background: `linear-gradient(135deg, ${C.blue}, ${C.light})`, opacity: selO, boxShadow: '0 8px 24px rgba(8,123,255,0.45)' }} />
        {opts.map(([t, I], i) => {
          const on = selO * clamp(1 - Math.abs(sel - i));
          return (
            <div key={t} style={{ position: 'relative', width: segW, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, fontFamily: TEXT, fontWeight: 700, fontSize: 25, color: on > 0.5 ? '#fff' : 'rgba(247,249,252,0.7)', whiteSpace: 'nowrap' }}>
              <I size={26} color={on > 0.5 ? '#fff' : 'rgba(247,249,252,0.7)'} stroke={2.2} />{t}
            </div>
          );
        })}
      </div>
      <div style={{ marginTop: 26, height: 100, borderRadius: 26, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', gap: 18, padding: '0 26px', opacity: clamp(loc * 1.6), transform: `translateY(${(1 - loc) * 24}px)` }}>
        <IPin size={34} color={C.light} stroke={2.2} />
        <div style={{ flex: 1 }}>
          <div style={{ fontFamily: TEXT, fontWeight: 700, fontSize: 26, color: C.white }}>Dans le Doubs (25)</div>
          <div style={{ fontFamily: TEXT, fontWeight: 500, fontSize: 20, color: C.grey, marginTop: 3 }}>Lieu à convenir ensemble</div>
        </div>
      </div>
      <div style={{ marginTop: 26, display: 'flex', justifyContent: 'flex-end', height: 62 }}>
        {frame >= need && (
          <div style={{ height: 62, padding: '0 26px', borderRadius: 31, background: 'rgba(8,123,255,0.18)', border: `2px solid ${C.light}`, display: 'flex', alignItems: 'center', gap: 10, fontFamily: TEXT, fontWeight: 800, fontSize: 25, color: '#fff', transform: `scale(${0.4 + 0.6 * nd})`, opacity: clamp(nd * 2) }}>
            <ICheck size={24} color={C.light} stroke={3} /> Selon vos besoins
          </div>
        )}
      </div>
    </div>
  );
};

/* ---------------- Vous / Nous ---------------- */
const tileT = (t: string, bg: string, fg: string) => (s: number) => (
  <div style={{ width: s, height: s, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', fontFamily: TITLE, fontWeight: 800, fontSize: s * 0.15, lineHeight: 1.05, color: fg, padding: s * 0.1, boxSizing: 'border-box' }}>{t}</div>
);
const tileA = (art: (w: number) => React.ReactNode, bg: string) => (s: number) => (
  <div style={{ width: s, height: s, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>{art(s * 0.82)}</div>
);
const tileR = (bg: string) => (s: number) => (
  <div style={{ width: s, height: s, position: 'relative', background: `radial-gradient(circle at 50% 60%, #8A5A31, ${bg})`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
    <Croissant w={s * 0.7} />
    <div style={{ position: 'absolute', right: s * 0.08, top: s * 0.08 }}><IPlay size={s * 0.16} color="#fff" stroke={2.4} /></div>
  </div>
);
const TILES = [
  tileT('Le pain\ndu jour', F.cream, F.brown), tileR(F.dark), tileA((w) => <Loaf w={w} />, F.sand),
  tileA((w) => <Baguette w={w} />, F.crust), tileT('Nouveau', F.brown, F.cream), tileR('#3A2414'),
  tileA((w) => <Croissant w={w} />, F.cream), tileT('Sortie\ndu four', F.crust, F.cream), tileA((w) => <Loaf w={w} />, '#EAD7B8'),
];

const SideLabel: React.FC<{ children: React.ReactNode; blue?: boolean }> = ({ children, blue }) => (
  <div style={{ display: 'inline-flex', height: 54, padding: '0 26px', borderRadius: 27, alignItems: 'center', fontFamily: TITLE, fontWeight: 800, fontSize: 28, color: '#fff', background: blue ? `linear-gradient(135deg, ${C.blue}, ${C.light})` : 'rgba(255,255,255,0.1)', border: blue ? 'none' : '1.5px solid rgba(255,255,255,0.2)' }}>{children}</div>
);

const Hearts: React.FC<{ at: number; x: number; y: number }> = ({ at, x, y }) => {
  const frame = useCurrentFrame();
  if (frame < at) return null;
  return (
    <>
      {Array.from({ length: 9 }).map((_, i) => {
        const t0 = at + i * 7;
        const k = (frame - t0) / 70;
        if (k < 0 || k > 1) return null;
        const dx = (rnd(i + 3) - 0.5) * 140 + Math.sin(k * 6 + i) * 14;
        return <div key={i} style={{ position: 'absolute', left: x + dx - 20, top: y - k * 300, opacity: Math.sin(Math.PI * k), transform: `scale(${0.7 + rnd(i) * 0.6})` }}><IHeart size={40} color={i % 3 ? '#FF5A7A' : C.light} stroke={2.4} /></div>;
      })}
    </>
  );
};

/* ---------------- scène ---------------- */
const Scene: React.FC = () => {
  const frame = useCurrentFrame();
  const { wf, cf, f, tl } = useTL();
  const ec = f(tl.endcard);
  const K = {
    open: cf('open'), publier: cf('publier'), clients: cf('clients'), devis: cf('devis'), reste: cf('reste'), reseaux: cf('reseaux'), apres: cf('apres'), take: cf('take'),
    s1: cf('step1'), activite: cf('activite'), style: cf('style'), montrer: cf('montrer'),
    s2: cf('step2'), planning: cf('planning'), s3: cf('step3'), visuels: cf('visuels'), couleurs: cf('couleurs'),
    s4: cf('step4'), idee: cf('idee'), montage: cf('montage'), musique: cf('musique'), s5: cf('step5'), valid: cf('valid'), publie: cf('publie'),
    meet: cf('meet'), voix: cf('voix'), rencontrer: cf('rencontrer'), besoins: cf('besoins'), split: cf('split'), metier: cf('metier'), nous: cf('nous'), vivre: cf('vivre'),
  };
  const s2Start = wf('s2.0');

  /* ---- scène 1 : la liste ---- */
  const items: Item[] = [
    { at: K.open + 8, icon: IShare, label: 'Publier sur les réseaux' },
    { at: K.clients, icon: IPhone, label: 'Rappeler un client' },
    { at: K.devis, icon: IMail, label: 'Envoyer les devis' },
    { at: K.reste, icon: IBag, label: 'Commander la farine' },
    { at: K.reste + 16, icon: IBread, label: 'Préparer les commandes' },
  ];
  const ins = items.map((it) => (frame < it.at ? 0 : spr(frame, it.at, { damping: 16, stiffness: 150 })));
  const n = ins.reduce((a, v) => a + v, 0);
  const listP = spr(frame, K.open, { damping: 17, stiffness: 120 });
  const listOut = lerp(frame, s2Start - 2, s2Start + 24, 0, 1, easeInOut);
  const hlPub = inOut(frame, K.publier, K.clients - 10, 8, 14);
  const late = lerp(frame, K.apres, K.apres + 16, 0, 1, easeInOut) * (1 - lerp(frame, K.take, K.take + 10, 0, 1));
  const amber = inOut(frame, K.reseaux, K.apres, 6, 10);
  const taken = frame < K.take ? 0 : spr(frame, K.take, { damping: 12, stiffness: 160 });
  const flyOut = lerp(frame, K.s1 - 14, K.s1 + 6, 0, 1, easeInOut);
  const showList = frame >= K.open - 2 && frame < K.s1 + 8;
  // la ligne « réseaux » : position dans la liste, puis au centre de l'écran
  const LIST_TOP = 540, ROW0 = 118, STEP = 112;
  const pubIdx = ins.slice(1).reduce((a, v) => a + v, 0);
  const pubListY = LIST_TOP + ROW0 + pubIdx * STEP;
  const pubY = pubListY + (880 - pubListY) * listOut - flyOut * 120;

  /* ---- planning : états des cases ---- */
  const planIn = (i: number) => { const a = K.planning + week(PLAN[i].d) * 12 + (i % 3) * 4; return frame < a ? 0 : spr(frame, a, { damping: 15, stiffness: 150 }); };
  const posts = PLAN.map((p, i) => ({ p, i })).filter(({ p }) => p.k !== 'reel');
  const reels = PLAN.map((p, i) => ({ p, i })).filter(({ p }) => p.k === 'reel');
  const madeAt = (i: number) => {
    const pj = posts.findIndex((x) => x.i === i);
    if (pj >= 0) return K.couleurs + 26 + pj * 6;
    return K.montage + 10 + reels.findIndex((x) => x.i === i) * 10;
  };
  const state = (i: number): SlotState => {
    const m = madeAt(i);
    const okA = K.valid + 6 + week(PLAN[i].d) * 5;
    const pubA = K.publie + week(PLAN[i].d) * 6 + (i % 3) * 2;
    return {
      plan: planIn(i),
      made: frame < m ? 0 : spr(frame, m, { damping: 14, stiffness: 160 }),
      ok: frame < okA ? 0 : spr(frame, okA, { damping: 11, stiffness: 180 }),
      pub: lerp(frame, pubA, pubA + 10, 0, 1),
    };
  };
  const planP = spr(frame, K.s2, { damping: 17, stiffness: 120 });
  const planO = clamp(planP * 1.5) * lerp(frame, K.meet - 6, K.meet + 14, 1, 0);
  const planScale = 1 - 0.27 * lerp(frame, K.s3 - 8, K.s3 + 18, 0, 1, easeInOut);
  const planY = 520 + (1 - planP) * 70;
  const showPlan = frame >= K.s2 - 2 && frame < K.meet + 16;

  /* ---- Vous / Nous ---- */
  const leftP = spr(frame, K.split, { damping: 17, stiffness: 120 });
  const slide = lerp(frame, K.nous - 6, K.nous + 20, 0, 1, easeInOut);
  const rightP = frame < K.nous - 4 ? 0 : spr(frame, K.nous - 4, { damping: 17, stiffness: 120 });
  const splitO = lerp(frame, ec - 16, ec + 4, 1, 0);
  const reveal = (i: number) => lerp(frame, K.nous + 10 + i * 5, K.nous + 24 + i * 5, 0, 1);

  const railO = inOut(frame, K.s1 - 6, K.meet - 6, 14, 14);
  const demoO = inOut(frame, K.s1, ec - 14, 16, 12);
  const glow = 0.15 + 0.25 * taken * (1 - lerp(frame, K.s1, K.s1 + 30, 0, 1)) + 0.3 * lerp(frame, K.publie, K.publie + 20, 0, 1) * (1 - lerp(frame, K.meet, K.meet + 30, 0, 1)) + 0.35 * lerp(frame, K.vivre, K.vivre + 20, 0, 1) * splitO;
  const tapX = X0 + W - 28 - 20 - 80, tapY = 1012 + 24 + 44 + 52; // bouton « Valider » dans le panneau

  const T = 262, Z = 68;
  return (
    <>
      <Background cam={{ y: -frame * 0.2 }} glow={glow} dim={0.1 * late} />

      {/* scène 1 : la liste de la semaine */}
      {showList && (
        <>
          <div style={{ position: 'absolute', left: X0, top: LIST_TOP, width: W, height: ROW0 + n * STEP + 14, borderRadius: 38, ...glass(0.45), opacity: clamp(listP * 1.5) * (1 - listOut), transform: `translateY(${(1 - listP) * 60}px) scale(${1 - listOut * 0.05})`, filter: listOut > 0 ? `blur(${listOut * 6}px)` : undefined }}>
            <div style={{ position: 'absolute', left: 30, top: 28, right: 30, display: 'flex', alignItems: 'center', gap: 16 }}>
              <ICal size={36} color={C.light} stroke={2} />
              <div style={{ fontFamily: TITLE, fontWeight: 800, fontSize: 34, color: C.white, flex: 1, letterSpacing: -0.6 }}>À faire cette semaine</div>
              <div style={{ fontFamily: TEXT, fontWeight: 600, fontSize: 22, color: C.grey }}>{Math.round(n)} tâches</div>
            </div>
          </div>
          {items.slice(1).map((it, k) => {
            const j = k + 1;
            const idx = ins.slice(j + 1).reduce((a, v) => a + v, 0);
            const dx = lerp(frame, s2Start + k * 3, s2Start + 18 + k * 3, 0, 1, easeInOut);
            return (
              <div key={it.label} style={{ position: 'absolute', left: X0, top: LIST_TOP + ROW0 + idx * STEP - 24, width: W, height: 98 }}>
                <TodoRow y={0} o={clamp(ins[j] * 1.6) * (1 - dx)} icon={it.icon} label={it.label} style={{ transform: `translateX(${(1 - ins[j]) * -60 - dx * 260}px) scale(${0.9 + 0.1 * ins[j]})` }} />
              </div>
            );
          })}
          {/* la tâche « réseaux » */}
          <div style={{ position: 'absolute', left: X0, top: pubY - 24, width: W, height: 98, opacity: clamp(ins[0] * 1.6) * (1 - flyOut), transform: `scale(${1 + 0.06 * listOut}) rotate(${late * -1.6}deg) translateX(${late * 14}px)` }}>
            <TodoRow y={0} o={1} icon={IShare} label="Publier sur les réseaux" dim={late} check={taken}
              style={{ background: taken > 0 ? 'rgba(8,123,255,0.14)' : undefined, border: taken > 0 ? `1.5px solid ${C.light}` : amber > 0 ? `1.5px solid rgba(233,166,72,${amber})` : undefined,
                boxShadow: `0 0 0 ${hlPub * 3}px rgba(0,168,255,${hlPub * 0.8}), 0 0 ${40 * Math.max(hlPub, taken)}px rgba(8,123,255,${0.5 * Math.max(hlPub, taken)}), 0 0 ${30 * amber}px rgba(233,166,72,${0.5 * amber})` }}>
              {taken > 0.02 ? <Tag s={taken} bg={`linear-gradient(135deg, ${C.blue}, ${C.light})`} icon={ICheck}>Pris en charge</Tag>
                : late > 0.02 ? <Tag s={late} bg="rgba(233,166,72,0.18)" color="#E9A648" icon={IClock}>Reporté</Tag>
                  : <Tag s={hlPub} bg="rgba(8,123,255,0.18)" color={C.light}>Important</Tag>}
            </TodoRow>
          </div>
          {/* signature sous la tâche prise en charge */}
          {frame >= K.take + 10 && (
            <div style={{ position: 'absolute', left: 0, width: 1080, top: pubY + 100, display: 'flex', justifyContent: 'center', opacity: clamp(spr(frame, K.take + 10) * 1.5) * (1 - flyOut) }}>
              <div style={{ height: 58, padding: '0 26px', borderRadius: 29, ...glass(0.7), display: 'flex', alignItems: 'center', gap: 12, fontFamily: TEXT, fontWeight: 700, fontSize: 25, color: C.white, transform: `translateY(${(1 - spr(frame, K.take + 10)) * 20}px)` }}>
                <div style={{ width: 12, height: 12, borderRadius: 6, background: C.light, boxShadow: `0 0 10px ${C.light}` }} /> WebPro Agency s'en occupe
              </div>
            </div>
          )}
        </>
      )}

      <Rail steps={[K.s1, K.s2, K.s3, K.s4, K.s5]} o={railO} />

      {/* étape 01 */}
      <BrandCard at={K.s1} act={K.activite} sty={K.style} show={K.montrer} out={K.s2 - 12} />

      {/* étapes 02 → 05 */}
      {showPlan && <Planning state={state} o={planO} y={planY} scale={planScale} />}
      <Deck at={K.s3} out={K.s4 - 10} title="Vos visuels" icon={IImage}><VisualMaker mk={K.visuels} col={K.couleurs} /></Deck>
      <Deck at={K.s4} out={K.s5 - 10} title="Vos Reels" icon={IFilm}><ReelMaker idea={K.idee} cut={K.montage} mus={K.musique} start={K.s4} /></Deck>
      <Deck at={K.s5} out={K.meet - 8} title="Validation et publication" icon={ICheck}><Approve valid={K.valid} pub={K.publie} /></Deck>
      <Ripple at={K.valid + 2} x={tapX} y={tapY} r={60} color="#fff" />
      <Touch x={tapX} y={tapY} o={inOut(frame, K.valid - 16, K.valid + 16, 8, 10)} press={inOut(frame, K.valid, K.valid + 8, 3, 6)} />

      {/* rendez-vous */}
      <Meet at={K.meet} voix={K.voix} meet={K.rencontrer} need={K.besoins} out={K.split - 10} />

      {/* Vous / Nous */}
      {frame >= K.split - 2 && frame < ec + 6 && (
        <div style={{ position: 'absolute', inset: 0, opacity: splitO }}>
          <div style={{ position: 'absolute', left: 90 + (1 - slide) * 225, top: 540, width: 420, height: 860, borderRadius: 40, ...glass(0.35), opacity: clamp(leftP * 1.5), transform: `translateY(${(1 - leftP) * 60}px)`, overflow: 'hidden' }}>
            <div style={{ position: 'absolute', left: 0, right: 0, top: 34, display: 'flex', justifyContent: 'center' }}><SideLabel>Vous</SideLabel></div>
            <div style={{ position: 'absolute', left: 30, right: 30, top: 150, height: 470, borderRadius: 30, background: `linear-gradient(170deg, ${F.cream}, ${F.sand})`, overflow: 'hidden' }}>
              <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 150, background: 'linear-gradient(180deg, #B07A45, #8A5A31)' }} />
              <div style={{ position: 'absolute', left: 40, top: 128 }}><Loaf w={280} /></div>
              <div style={{ position: 'absolute', left: 20, top: 258, transform: 'rotate(-4deg)' }}><Baguette w={320} /></div>
              <div style={{ position: 'absolute', left: 150, top: 330 }}><Croissant w={180} /></div>
              {[0, 1, 2].map((i) => { const k = ((frame - K.split) * 0.9 + i * 30) % 90; return <div key={i} style={{ position: 'absolute', left: 120 + i * 50, top: 110 - k, width: 18, height: 60, borderRadius: 10, background: 'rgba(255,255,255,0.75)', filter: 'blur(7px)', opacity: (1 - k / 90) * 0.8 }} />; })}
            </div>
            <div style={{ position: 'absolute', left: 0, right: 0, top: 650, textAlign: 'center', fontFamily: TITLE, fontWeight: 800, fontSize: 40, color: C.white, letterSpacing: -0.8 }}>Votre métier</div>
            <div style={{ position: 'absolute', left: 0, right: 0, top: 706, display: 'flex', justifyContent: 'center', gap: 10, alignItems: 'center', fontFamily: TEXT, fontWeight: 600, fontSize: 24, color: C.grey, opacity: lerp(frame, K.metier, K.metier + 14, 0, 1) }}>
              <IClock size={24} color={C.light} stroke={2.2} /> Votre temps, pour vous
            </div>
          </div>
          {rightP > 0.001 && (
            <>
              <div style={{ position: 'absolute', left: 528, top: 600, width: 2, height: 740, background: 'linear-gradient(180deg, rgba(0,168,255,0), rgba(0,168,255,0.7), rgba(0,168,255,0))', opacity: clamp(rightP * 1.5) }} />
              <div style={{ position: 'absolute', left: 548, top: 540, width: 382, height: 860, opacity: clamp(rightP * 1.5), transform: `translateX(${(1 - rightP) * 120}px)` }}>
                <div style={{ position: 'absolute', left: 0, right: 0, top: 34, display: 'flex', justifyContent: 'center' }}><SideLabel blue>Nous</SideLabel></div>
                <Phone x={191} y={520} scale={0.74} ry={-6} screenBg="#0F1114">
                  <ProfileScreen name="Boulangerie Exemple" sub="Artisan boulanger · Doubs" initials="BE" avatarBg={F.crust} avatarFg={F.cream} tiles={TILES} reveal={reveal}
                    stories={[{ label: 'Fournil', c: F.crust }, { label: 'Nouveau', c: F.gold }, { label: 'Boutique', c: F.brown }]} storyHl={lerp(frame, K.vivre, K.vivre + 30, 0, 1)} />
                </Phone>
                <Hearts at={K.vivre} x={290} y={760} />
              </div>
            </>
          )}
        </div>
      )}

      <DemoTag y={1478} opacity={demoO} />

      {/* titres */}
      <Kinetic top={T} size={Z} out={K.reseaux - 8} glow words={[{ t: 'Il faudrait publier', at: wf('s0:faudrait') }, { t: 'régulièrement…', at: wf('s0:regulierement'), color: C.blue, br: true }]} />
      <Kinetic top={T} size={Z} out={s2Start - 8} glow words={[{ t: 'Mais les réseaux', at: K.reseaux }, { t: 'passent après.', at: K.apres, color: C.blue, br: true }]} />
      <Kinetic top={T} size={Z} out={K.s1 - 8} glow words={[{ t: "C'est ce qu'on", at: s2Start + 4 }, { t: 'prend en charge.', at: K.take, color: C.blue, br: true }]} />
      <Kinetic top={T - 4} size={60} out={K.s2 - 8} glow words={[{ t: 'On apprend à', at: wf('s3:apprend') }, { t: 'vous connaître.', at: wf('s3:connaitre'), color: C.blue }]} />
      <Kinetic top={T - 4} size={60} out={K.s3 - 8} glow words={[{ t: 'Un planning', at: K.planning - 6 }, { t: 'de publications.', at: wf('s4:publications'), color: C.blue }]} />
      <Kinetic top={T - 4} size={60} out={K.s4 - 8} glow words={[{ t: 'Vos visuels,', at: K.visuels }, { t: 'à vos couleurs.', at: K.couleurs, color: C.blue }]} />
      <Kinetic top={T - 4} size={60} out={K.s5 - 8} glow words={[{ t: 'Vos Reels,', at: wf('s6:reels') }, { t: 'de A à Z.', at: K.montage, color: C.blue }]} />
      <Kinetic top={T - 4} size={60} out={K.meet - 8} glow words={[{ t: 'Vous validez,', at: K.valid }, { t: 'on publie.', at: K.publie, color: C.blue }]} />
      <Kinetic top={T} size={Z} out={K.rencontrer - 8} glow words={[{ t: "Envie d'en parler", at: wf('s8:parler') }, { t: 'de vive voix ?', at: K.voix, color: C.blue, br: true }]} />
      <Kinetic top={T} size={Z} out={K.split - 8} glow words={[{ t: 'On peut', at: K.rencontrer }, { t: 'se rencontrer.', at: K.rencontrer + 8, color: C.blue, br: true }]} />
      <Kinetic top={T} size={Z} out={K.nous - 8} glow words={[{ t: 'Votre temps,', at: wf('s9:temps') }, { t: 'pour votre métier.', at: K.metier, color: C.blue, br: true }]} />
      <Kinetic top={T} size={Z} out={ec - 12} glow words={[{ t: 'Nous, on fait', at: K.nous }, { t: 'vivre votre page.', at: K.vivre, color: C.blue, br: true }]} />

      <EndCard at={ec} />
    </>
  );
};

export const X2: React.FC<{ safe?: boolean; cover?: string }> = ({ safe, cover }) => (
  <Shell tl={tlData as unknown as Timeline} safe={safe} cover={cover}><Scene /></Shell>
);
