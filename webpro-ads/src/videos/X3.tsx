import React from 'react';
import { useCurrentFrame } from 'remotion';
import tlData from '../../data/timeline/x3.json';
import { Shell } from '../components/Shell';
import { Background } from '../components/Background';
import { Kinetic } from '../components/Kinetic';
import { Phone, Laptop, DemoTag } from '../components/Devices';
import { MenuiserieDesktop, MenuiserieMobile, WoodPanel, wood } from '../components/Mockups';
import { EndCard } from '../components/EndCard';
import { TraceLine } from '../components/TraceLine';
import { CallScreen, Pill, ProfileScreen, Ripple, Touch, glass } from '../components/Kit2';
import { ISearch, IPhone, IClock, IPin, IPlay, IGrid, IImage, IFilm, IGrid as IServices, ICheck, IPen, ISparkle, IEye } from '../components/Icons';
import { useTL, Timeline } from '../lib/timeline';
import { spr, lerp, inOut, easeInOut, clamp } from '../lib/anim';
import { C, TEXT, TITLE } from '../theme';

/* Vidéo 3 (série 3) — « Avant / Après » : la même entreprise fictive, vue par un futur client, sans puis avec WebPro Agency. */

const M = { dark: '#231A13', oak: '#B5793F', cream: '#F5F0E9', gold: '#E2B07A' };

/* ---------------- écran de recherche (générique, aucune marque) ---------------- */
const QUERY = 'menuiserie doubs';
const Bar: React.FC<{ w: string; h: number; c?: string; m?: string }> = ({ w, h, c = '#E3E7EE', m = '0' }) => (
  <div style={{ width: w, height: h, borderRadius: h / 2, background: c, margin: m }} />
);
const Search: React.FC<{ typed: number; res: number; after: number; focus: number; other: number; press: number }> = ({ typed, res, after, focus, other, press }) => {
  const q = QUERY.slice(0, Math.round(QUERY.length * typed));
  const card = (i: number) => {
    const r = clamp(res * 3 - i);
    return { opacity: r, transform: `translateY(${(1 - r) * 26}px)` };
  };
  const dimOthers = focus * (1 - after) * 0.5;
  return (
    <div style={{ width: 390, height: 844, background: '#F4F6F9', fontFamily: TEXT, color: '#14171C', position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 18, right: 18, top: 68, height: 56, borderRadius: 28, background: '#fff', boxShadow: '0 6px 20px rgba(10,20,40,0.08)', display: 'flex', alignItems: 'center', gap: 12, padding: '0 20px' }}>
        <ISearch size={22} color="#5b6472" />
        <div style={{ fontSize: 18, fontWeight: 500 }}>{q}<span style={{ display: 'inline-block', width: 2, height: 22, marginLeft: 2, verticalAlign: -4, background: C.blue, opacity: typed < 1 ? 1 : 0 }} /></div>
      </div>
      <div style={{ position: 'absolute', left: 18, right: 18, top: 146 }}>
        {/* résultat 1 : une autre entreprise, générique */}
        <div style={{ ...card(0), background: '#fff', borderRadius: 18, padding: 16, marginBottom: 14, opacity: card(0).opacity * (1 - dimOthers), boxShadow: other > 0.02 ? `0 0 0 ${other * 3}px #9AA3B2, 0 12px 30px rgba(10,20,40,${other * 0.18})` : '0 4px 14px rgba(10,20,40,0.05)' }}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <div style={{ width: 46, height: 46, borderRadius: 11, background: 'linear-gradient(135deg,#C9CED8,#AEB5C2)' }} />
            <div style={{ flex: 1, whiteSpace: 'nowrap' }}>
              <div style={{ fontWeight: 700, fontSize: 17 }}>Autre menuiserie</div>
              <div style={{ fontSize: 13.5, color: '#5b6472', marginTop: 4 }}>Site internet · Horaires</div>
            </div>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 5, padding: '8px 12px', borderRadius: 20, background: '#1F2937', color: '#fff', fontWeight: 600, fontSize: 13, transform: `scale(${1 - press * 0.08})` }}>
              <IPhone size={15} color="#fff" /> Appeler
            </div>
          </div>
        </div>
        {/* résultat 2 : Menuiserie Exemple, avant / après */}
        <div style={{ ...card(1), position: 'relative', background: '#fff', borderRadius: 18, padding: 16, marginBottom: 14, transform: `${card(1).transform} scale(${1 + focus * 0.035})`,
          boxShadow: after > 0.5 ? `0 0 0 3px ${C.blue}, 0 14px 34px rgba(8,123,255,0.28)` : focus > 0.02 ? `0 0 0 ${focus * 3}px #9AA3B2, 0 12px 30px rgba(10,20,40,${focus * 0.15})` : '0 4px 14px rgba(10,20,40,0.05)' }}>
          {after < 0.5 ? (
            <div style={{ display: 'flex', gap: 12, alignItems: 'center', opacity: 1 - other * 0.45 }}>
              <div style={{ width: 54, height: 54, borderRadius: 12, background: '#E6E8EC', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#A2A9B5', fontFamily: TITLE, fontWeight: 800, fontSize: 18 }}>ME</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 18, color: '#3A4150' }}>Menuiserie Exemple</div>
                <div style={{ fontSize: 13.5, color: '#8A93A3', marginTop: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ display: 'inline-block', width: 14, height: 14, borderRadius: 7, border: '2px solid #A2A9B5', position: 'relative' }}><span style={{ position: 'absolute', left: -2, top: 4, width: 14, height: 2, background: '#A2A9B5', transform: 'rotate(-45deg)' }} /></span>
                  Pas de site internet
                </div>
              </div>
            </div>
          ) : (
            <>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <div style={{ width: 54, height: 54, borderRadius: 12, overflow: 'hidden' }}><WoodPanel style={{ width: 54, height: 54 }} hue={30} light={50} /></div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 12.5, color: '#5b6472' }}>Site internet</div>
                  <div style={{ fontWeight: 700, fontSize: 18, color: '#0A57C2', marginTop: 2 }}>Menuiserie Exemple</div>
                  <div style={{ fontSize: 13, color: '#5b6472', marginTop: 3 }}>Réalisations · Horaires · Contact</div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                {[0, 1, 2].map((k) => <WoodPanel key={k} style={{ flex: 1, height: 62, borderRadius: 10 }} hue={[26, 32, 20][k]} light={[44, 58, 34][k]} angle={[90, 0, 45][k]} />)}
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                <div style={{ flex: 1, height: 38, borderRadius: 19, border: `1.5px solid ${C.blue}`, color: C.blue, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600, fontSize: 14 }}>Voir le site</div>
                <div style={{ flex: 1, height: 38, borderRadius: 19, background: C.blue, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontWeight: 600, fontSize: 14 }}><IPhone size={15} color="#fff" /> Appeler</div>
              </div>
            </>
          )}
        </div>
        {[2, 3].map((i) => (
          <div key={i} style={{ ...card(i), background: '#fff', borderRadius: 18, padding: 18, marginBottom: 14, opacity: card(i).opacity * (1 - dimOthers) }}>
            <Bar w="38%" h={11} /><Bar w="72%" h={15} c="#D5DBE4" m="10px 0" /><Bar w="90%" h={10} c="#E8EBF1" />
          </div>
        ))}
      </div>
    </div>
  );
};

/* ---------------- page sociale laissée à l'abandon (fictive) ---------------- */
const OldProfile: React.FC<{ since: number; dark: number; info: number }> = ({ since, dark, info }) => (
  <div style={{ width: 390, height: 844, background: '#15171B', color: '#C9CCD2', fontFamily: TEXT, position: 'relative', overflow: 'hidden' }}>
    <div style={{ position: 'absolute', left: 0, right: 0, top: 64 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '0 20px' }}>
        <div style={{ width: 80, height: 80, borderRadius: '50%', background: '#2A2D33', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: TITLE, fontWeight: 800, fontSize: 24, color: '#6B7079' }}>ME</div>
        <div>
          <div style={{ fontWeight: 700, fontSize: 20, color: '#B9BDC4' }}>Menuiserie Exemple</div>
          <div style={{ fontSize: 14, opacity: 0.55, marginTop: 4 }}>Menuiserie</div>
        </div>
      </div>
      <div style={{ margin: '18px 20px 0', height: 40, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontSize: 14, fontWeight: 600,
        background: `rgba(255,255,255,${0.05 + since * 0.05})`, color: `rgba(230,232,236,${0.45 + since * 0.4})`, boxShadow: since > 0.02 ? `0 0 0 ${since * 2}px rgba(200,205,214,0.35)` : 'none', transform: `scale(${1 + since * 0.03})` }}>
        <IClock size={16} color="#AEB3BC" /> Dernière publication : il y a longtemps
      </div>
      <div style={{ display: 'flex', borderTop: '1px solid #25282E', borderBottom: '1px solid #25282E', height: 44, alignItems: 'center', justifyContent: 'space-around', marginTop: 16 }}>
        <IGrid size={20} color="#777" /><IPlay size={20} color="#555" />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 129px)', gap: 1.5 }}>
        {[[24, 30], [20, 26], [28, 34], [22, 24], [26, 32], [18, 22]].map(([h, l], i) => (
          <div key={i} style={{ width: 129, height: 129, overflow: 'hidden' }}>
            <WoodPanel style={{ width: 129, height: 129, filter: `saturate(${0.35 - dark * 0.2}) brightness(${0.8 - dark * 0.42}) blur(${0.6 + dark * 2.6}px)`, transform: 'scale(1.06)' }} hue={h} light={l} angle={i * 37} />
          </div>
        ))}
      </div>
      <div style={{ margin: '18px 20px 0', borderRadius: 14, background: '#1C1F24', padding: '6px 18px', opacity: clamp(info * 1.4), transform: `translateY(${(1 - info) * 20}px)` }}>
        {[[IClock, 'Horaires'], [IPhone, 'Téléphone'], [IPin, 'Adresse']].map(([I, t], i) => {
          const Ico = I as React.FC<any>;
          const r = clamp(info * 3 - i);
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, height: 50, borderBottom: i < 2 ? '1px solid #2A2D33' : 'none', opacity: r }}>
              <Ico size={18} color="#7D838D" /><span style={{ flex: 1, fontSize: 15, color: '#9CA1AA' }}>{t as string}</span>
              <span style={{ width: 30, height: 30, borderRadius: 15, background: '#2A2D33', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: TITLE, fontWeight: 800, fontSize: 17, color: '#8A9099' }}>?</span>
            </div>
          );
        })}
      </div>
    </div>
  </div>
);

/* ---------------- page sociale vivante (fictive), dans la charte de la menuiserie ---------------- */
const woodT = (h: number, l: number, a: number) => (s: number) => <WoodPanel style={{ width: s, height: s }} hue={h} light={l} angle={a} />;
const textT = (t: string, bg: string, fg: string) => (s: number) => (
  <div style={{ width: s, height: s, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', fontFamily: TITLE, fontWeight: 800, fontSize: s * 0.145, lineHeight: 1.06, color: fg, padding: s * 0.1, boxSizing: 'border-box' }}>{t}</div>
);
const reelT = (h: number, l: number) => (s: number) => (
  <div style={{ width: s, height: s, position: 'relative' }}>
    <WoodPanel style={{ width: s, height: s }} hue={h} light={l} angle={20} />
    <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(0,0,0,0) 50%, rgba(0,0,0,0.45))' }} />
    <div style={{ position: 'absolute', right: s * 0.08, top: s * 0.08 }}><IPlay size={s * 0.17} color="#fff" stroke={2.4} /></div>
  </div>
);
const TILES = [
  textT('Nouvelle réalisation', M.dark, M.gold), woodT(30, 50, 90), reelT(22, 40),
  woodT(34, 62, 45), textT('Sur mesure', M.cream, M.dark), reelT(32, 56),
  textT('Escalier chêne', M.oak, '#fff'), woodT(26, 44, 0), woodT(20, 36, 45),
];

/** Bandeau de notification dans l'écran du téléphone. */
const Notif: React.FC<{ at: number; text: string; icon: React.FC<any>; y?: number; out?: number }> = ({ at, text, icon: I, y = 58, out = 1e9 }) => {
  const frame = useCurrentFrame();
  const p = spr(frame, at, { damping: 15, stiffness: 140 });
  const o = lerp(frame, out, out + 14, 1, 0);
  if (frame < at || o <= 0) return null;
  return (
    <div style={{ position: 'absolute', left: 14, right: 14, top: y + (1 - p) * -130, height: 64, borderRadius: 20, background: 'rgba(30,34,42,0.97)', border: '1px solid rgba(255,255,255,0.08)', boxShadow: '0 12px 30px rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', gap: 12, padding: '0 16px', opacity: clamp(p * 2) * o, zIndex: 7 }}>
      <div style={{ width: 38, height: 38, borderRadius: 11, background: `linear-gradient(135deg, ${C.blue}, ${C.light})`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><I size={20} color="#fff" stroke={2.2} /></div>
      <div style={{ fontFamily: TEXT, color: '#fff' }}>
        <div style={{ fontWeight: 700, fontSize: 15 }}>Menuiserie Exemple</div>
        <div style={{ fontSize: 13.5, opacity: 0.75, marginTop: 2 }}>{text}</div>
      </div>
    </div>
  );
};

/* ---------------- étiquette Avant / Après ---------------- */
const Chip: React.FC<{ after: number; o: number }> = ({ after, o }) => {
  const flip = Math.abs(after - 0.5) * 2; // 1 → 0 → 1 pendant la bascule
  const isAfter = after >= 0.5;
  return (
    <div style={{ position: 'absolute', left: 540, top: 262, transform: `translateX(-50%) scaleY(${0.2 + 0.8 * flip})`, opacity: o, height: 52, padding: '0 24px', borderRadius: 26, display: 'flex', alignItems: 'center', gap: 12,
      ...(isAfter ? { background: `linear-gradient(135deg, ${C.blue}, ${C.light})`, boxShadow: '0 10px 30px rgba(8,123,255,0.45)' } : { background: 'rgba(40,44,52,0.85)', border: '1.5px solid rgba(247,249,252,0.18)' }) }}>
      <div style={{ width: 12, height: 12, borderRadius: 6, background: isAfter ? '#fff' : '#8A909A' }} />
      <div style={{ fontFamily: TEXT, fontWeight: 700, fontSize: 22, letterSpacing: 5, color: isAfter ? '#fff' : 'rgba(247,249,252,0.75)' }}>{isAfter ? 'APRÈS' : 'AVANT'}</div>
    </div>
  );
};

/* ---------------- carte « première maquette gratuite » ---------------- */
const OfferCard: React.FC<{ at: number; free: number; out: number }> = ({ at, free, out }) => {
  const frame = useCurrentFrame();
  if (frame < at - 2) return null;
  const p = spr(frame, at, { damping: 17, stiffness: 110 });
  const o = lerp(frame, out, out + 16, 1, 0);
  const b = (k: number) => clamp(lerp(frame, at + 10 + k * 5, at + 24 + k * 5, 0, 1));
  const st = spr(frame, free, { damping: 11, stiffness: 170 });
  const shine = lerp(frame, free + 6, free + 40, -0.4, 1.4, easeInOut);
  return (
    <div style={{ position: 'absolute', left: 540 - 350, top: 640, width: 700, height: 640, borderRadius: 40, ...glass(0.8), opacity: clamp(p * 1.6) * o, transform: `translateY(${(1 - p) * 80 + (1 - o) * -40}px) scale(${0.92 + 0.08 * p})`, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 44, top: 40, display: 'flex', alignItems: 'center', gap: 16 }}>
        <div style={{ width: 58, height: 58, borderRadius: 18, background: `linear-gradient(135deg, ${C.blue}, ${C.light})`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><IPen size={30} color="#fff" stroke={2.2} /></div>
        <div style={{ fontFamily: TEXT, fontWeight: 600, fontSize: 30, color: C.white }}>Votre première maquette</div>
      </div>
      {/* maquette filaire qui se dessine */}
      <div style={{ position: 'absolute', left: 44, right: 44, top: 132, height: 300, borderRadius: 22, background: 'rgba(247,249,252,0.04)', border: '1.5px dashed rgba(0,168,255,0.45)', padding: 22, boxSizing: 'border-box' }}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', opacity: b(0) }}>
          <div style={{ width: 34, height: 34, borderRadius: 9, ...wood(28, 42, 45) }} />
          <Bar w="30%" h={14} c="rgba(247,249,252,0.55)" />
          <div style={{ flex: 1 }} />
          <Bar w="12%" h={10} c="rgba(247,249,252,0.25)" /><Bar w="12%" h={10} c="rgba(247,249,252,0.25)" />
          <div style={{ width: 90, height: 30, borderRadius: 15, background: C.blue }} />
        </div>
        <div style={{ display: 'flex', gap: 18, marginTop: 22 }}>
          <div style={{ flex: 1, opacity: b(1), transform: `translateY(${(1 - b(1)) * 14}px)` }}>
            <Bar w="85%" h={22} c="rgba(247,249,252,0.8)" /><Bar w="60%" h={22} c="rgba(247,249,252,0.8)" m="10px 0 18px" />
            <Bar w="90%" h={10} c="rgba(247,249,252,0.3)" /><Bar w="70%" h={10} c="rgba(247,249,252,0.3)" m="8px 0 18px" />
            <div style={{ width: 130, height: 34, borderRadius: 17, background: M.oak }} />
          </div>
          <div style={{ width: 230, height: 150, borderRadius: 16, overflow: 'hidden', opacity: b(2), transform: `scale(${0.9 + 0.1 * b(2)})` }}><WoodPanel style={{ width: 230, height: 150 }} hue={30} light={50} /></div>
        </div>
        <div style={{ display: 'flex', gap: 12, marginTop: 18, opacity: b(3) }}>
          {[0, 1, 2].map((k) => <div key={k} style={{ flex: 1, height: 26, borderRadius: 8, background: 'rgba(247,249,252,0.12)' }} />)}
        </div>
      </div>
      {/* tampon « gratuite » */}
      <div style={{ position: 'absolute', left: 350, top: 530, transform: `translate(-50%, -50%) scale(${frame < free ? 0 : 1.5 - 0.5 * st}) rotate(${(1 - st) * -8}deg)`, opacity: frame < free ? 0 : clamp(st * 2) }}>
        <div style={{ position: 'relative', height: 104, padding: '0 46px 0 34px', borderRadius: 52, background: `linear-gradient(135deg, ${C.blue}, ${C.light})`, boxShadow: '0 18px 50px rgba(8,123,255,0.5), inset 0 1px 0 rgba(255,255,255,0.35)', display: 'flex', alignItems: 'center', gap: 18, overflow: 'hidden' }}>
          <div style={{ width: 56, height: 56, borderRadius: 28, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ICheck size={34} color={C.blue} stroke={3} /></div>
          <div style={{ fontFamily: TITLE, fontWeight: 800, fontSize: 60, color: '#fff', letterSpacing: -1 }}>Gratuite</div>
          <div style={{ position: 'absolute', top: '-40%', left: `${shine * 100 - 20}%`, width: '22%', height: '180%', transform: 'rotate(20deg)', background: 'linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,0.45), rgba(255,255,255,0))' }} />
        </div>
      </div>
    </div>
  );
};

/* ---------------- petite étiquette au-dessus d'un téléphone ---------------- */
const Tag: React.FC<{ cx: number; y: number; text: string; o: number; blue?: boolean }> = ({ cx, y, text, o, blue }) => (
  <div style={{ position: 'absolute', left: cx, top: y, transform: 'translateX(-50%)', height: 48, padding: '0 22px', borderRadius: 24, display: 'flex', alignItems: 'center', fontFamily: TEXT, fontWeight: 700, fontSize: 20, letterSpacing: 4, opacity: o,
    ...(blue ? { background: `linear-gradient(135deg, ${C.blue}, ${C.light})`, color: '#fff', boxShadow: '0 10px 30px rgba(8,123,255,0.4)' } : { background: 'rgba(40,44,52,0.85)', color: 'rgba(247,249,252,0.7)', border: '1.5px solid rgba(247,249,252,0.16)' }) }}>{text}</div>
);

const Scene: React.FC = () => {
  const frame = useCurrentFrame();
  const { wf, cf, f, tl } = useTL();
  const ec = f(tl.endcard);
  const K = {
    results: cf('results'), nosite: cf('nosite'), page: cf('page'), since: cf('since'), dark: cf('dark'), info: cf('info'), hesite: cf('hesite'), back: cf('back'), call: cf('call'),
    after: cf('after'), same: cf('same'), agency: cf('agency'), site: cf('site'), services: cf('services'), horaires: cf('horaires'), bouton: cf('bouton'),
    page2: cf('page2'), visuels: cf('visuels'), reels: cf('reels'), coherent: cf('coherent'), reseaux: cf('reseaux'), compare: cf('compare'), change: cf('change'), offer: cf('offer'), free: cf('free'),
  };

  /* ---- bascule avant → après : une ligne de lumière traverse l'image ---- */
  const SW = 40;
  const sweep = lerp(frame, K.after, K.after + SW, 0, 1, easeInOut);
  const lineX = -120 + sweep * 1320;
  const after = clamp((lineX - 0) / 1080);
  const tint = 1 - after;

  /* ---- téléphone principal : position par phase ---- */
  const enter = spr(frame, 2, { damping: 18, stiffness: 80 });
  const toSite = lerp(frame, K.site - 6, K.site + 26, 0, 1, easeInOut);
  const toProfile = lerp(frame, K.page2 - 4, K.page2 + 26, 0, 1, easeInOut);
  const toPair = lerp(frame, K.coherent - 4, K.coherent + 26, 0, 1, easeInOut);
  const toCompare = lerp(frame, K.compare - 4, K.compare + 24, 0, 1, easeInOut);
  const pos = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);
  let P = [540, 1000, 0.98];
  P = pos(P, [758, 1130, 0.6], toSite);
  P = pos(P, [540, 965, 0.78], toProfile);
  P = pos(P, [800, 1000, 0.56], toPair);
  P = pos(P, [750, 1015, 0.62], toCompare);
  const changeP = lerp(frame, K.change - 4, K.change + 22, 0, 1, easeInOut);
  P = pos(P, [700, 1000, 0.72], changeP);
  const offerOut = lerp(frame, K.offer - 8, K.offer + 14, 0, 1, easeInOut);
  const [px, py, ps] = P;

  /* ---- écran du téléphone ---- */
  const typed = lerp(frame, 10, 10 + 52, 0, 1);
  const res = lerp(frame, K.results - 6, K.results + 14, 0, 1);
  const focus = inOut(frame, K.nosite, K.page + 4, 12, 10);
  const pageIn = lerp(frame, K.page, K.page + 22, 0, 1, easeInOut);
  const backP = lerp(frame, K.back, K.back + 20, 0, 1, easeInOut);
  const otherHl = inOut(frame, K.back + 14, K.after + 10, 10, 10);
  const press = inOut(frame, K.call - 2, K.call + 6, 4, 6);
  const callIn = lerp(frame, K.call + 10, K.call + 32, 0, 1, easeInOut);
  const siteIn = lerp(frame, K.site - 4, K.site + 22, 0, 1, easeInOut);
  const profIn = lerp(frame, K.page2, K.page2 + 22, 0, 1, easeInOut);
  // doigt : hésite sur la page puis touche « Appeler » chez l'autre entreprise
  const hes = Math.sin((frame - K.hesite) / 9) * 70 * inOut(frame, K.hesite, K.back - 6, 14, 10);
  const touchO = inOut(frame, K.hesite - 6, K.back - 4, 12, 8) + inOut(frame, K.back + 18, K.call + 12, 10, 10);
  const touchX = frame < K.back ? 200 + hes : 305;
  const touchY = frame < K.back ? 640 + Math.cos((frame - K.hesite) / 13) * 24 : 189;
  const hl = {
    gallery: inOut(frame, K.services, K.horaires - 2, 8, 10),
    hours: inOut(frame, K.horaires, K.bouton - 2, 8, 10),
    call: inOut(frame, K.bouton, K.page2 - 4, 8, 10),
  };
  const mScroll = lerp(frame, K.services - 10, K.services + 30, 0, 140, easeInOut) + lerp(frame, K.horaires - 6, K.horaires + 26, 0, 150, easeInOut) + lerp(frame, K.bouton - 6, K.bouton + 24, 0, 60, easeInOut);
  const reveal = (i: number) => lerp(frame, K.page2 + 14 + i * 7, K.page2 + 30 + i * 7, 0, 1);

  /* ---- ordinateur (site) ---- */
  const lapIn = lerp(frame, K.site - 2, K.site + 30, 0, 1, easeInOut) * (1 - lerp(frame, K.page2 - 6, K.page2 + 16, 0, 1, easeInOut));
  const lapPair = lerp(frame, K.coherent + 2, K.coherent + 30, 0, 1, easeInOut) * (1 - lerp(frame, K.compare - 6, K.compare + 14, 0, 1, easeInOut));
  const lapScroll = lerp(frame, K.services - 6, K.services + 40, 0, 360, easeInOut) * (1 - lerp(frame, K.page2 - 6, K.page2, 0, 1));

  /* ---- comparaison ---- */
  const oldIn = lerp(frame, K.compare, K.compare + 26, 0, 1, easeInOut) * (1 - offerOut);
  const oldDim = changeP;

  const glow = lerp(frame, K.after + 10, K.after + 40, 0, 0.55) * (1 - lerp(frame, ec - 20, ec + 20, 0, 0.5)) + lerp(frame, K.free, K.free + 20, 0, 0.35) * (1 - lerp(frame, ec, ec + 30, 0, 1));
  const phoneO = clamp(enter * 2) * (1 - offerOut);
  const chipO = clamp(enter * 2) * (1 - lerp(frame, K.compare - 10, K.compare + 6, 0, 1));
  const demoO = inOut(frame, 30, K.offer - 10, 20, 12);
  const demoY = 1458 + 2 * toSite - 20 * toProfile - 42 * toPair + 10 * toCompare;

  // titres : une seule ligne de lecture en haut, chacun sort quand le suivant arrive
  const T = 336, Z = 62;
  const grey = 'rgba(247,249,252,0.55)';
  return (
    <>
      <Background cam={{ y: -frame * 0.22, s: 1 + after * 0.03 }} tint={tint * 0.85} dim={tint * 0.35} glow={glow} />

      {/* ordinateur : site complet (phase site, puis duo cohérence) */}
      {lapIn > 0.001 && (
        <Laptop x={540} y={800 + (1 - lapIn) * 240} scale={0.88} rx={6} ry={Math.sin(frame / 90) * 2} opacity={clamp(lapIn * 1.6)} sweepAt={K.site + 18} blur={(1 - lapIn) * 6}>
          <MenuiserieDesktop scroll={lapScroll} />
        </Laptop>
      )}
      {lapPair > 0.001 && (
        <Laptop x={410 - (1 - lapPair) * 120} y={930} scale={0.62} ry={10} rx={4} opacity={clamp(lapPair * 1.6)} blur={(1 - lapPair) * 6}>
          <MenuiserieDesktop scroll={0} />
        </Laptop>
      )}
      {lapPair > 0.001 && (
        <TraceLine d="M 420 760 Q 610 560 800 712" start={K.coherent + 22} dur={46} width={6} fadeOut={K.compare - 8} />
      )}
      {/* nuancier commun site + réseaux */}
      {lapPair > 0.001 && (
        <div style={{ position: 'absolute', left: 540, top: 1300, transform: 'translateX(-50%)', display: 'flex', gap: 22, alignItems: 'center', opacity: lapPair }}>
          {[M.dark, M.oak, M.gold, M.cream].map((c, i) => {
            const r = spr(frame, K.reseaux - 6 + i * 4, { damping: 13, stiffness: 160 });
            return <div key={i} style={{ width: 64, height: 64, borderRadius: 32, background: c, border: '3px solid rgba(247,249,252,0.85)', boxShadow: '0 10px 24px rgba(0,0,0,0.45)', transform: `scale(${r})` }} />;
          })}
        </div>
      )}

      {/* comparaison : l'ancienne page à gauche */}
      {oldIn > 0.001 && (
        <Phone x={330 - (1 - oldIn) * 160 - oldDim * 40} y={1015} scale={0.62 - oldDim * 0.08} ry={14} rx={4} opacity={clamp(oldIn * 1.6) * (1 - oldDim * 0.55)} blur={oldDim * 2.5}>
          <div style={{ position: 'absolute', inset: 0, filter: 'grayscale(0.5)' }}><OldProfile since={0} dark={1} info={1} /></div>
        </Phone>
      )}
      <Tag cx={330 - oldDim * 40} y={690 + oldDim * 30} text="AVANT" o={clamp(oldIn * 2) * (1 - oldDim * 0.4)} />
      <Tag cx={750 - 50 * changeP} y={690 - 72 * changeP} text="APRÈS" o={clamp(oldIn * 2)} blue />

      {/* téléphone principal */}
      {phoneO > 0.001 && (
        <Phone x={px} y={py + (1 - enter) * 900} scale={ps} ry={-6 + enter * 4 + Math.sin(frame / 80) * 2 - 10 * toCompare * (1 - changeP)} rx={5} opacity={phoneO} blur={offerOut * 10}
          sweepAt={K.after + 18}>
          {/* 1. recherche (avant) */}
          <div style={{ position: 'absolute', inset: 0, transform: `translateX(${-pageIn * 390 + backP * 390}px)` }}>
            <Search typed={typed} res={res} after={0} focus={focus} other={otherHl} press={press} />
          </div>
          {/* 2. page oubliée */}
          {frame < K.back + 22 && (
            <div style={{ position: 'absolute', inset: 0, transform: `translateX(${(1 - pageIn) * 390 + backP * 390}px)` }}>
              <OldProfile since={inOut(frame, K.since, K.dark + 10, 10, 14)} dark={lerp(frame, K.dark, K.dark + 30, 0, 1)} info={lerp(frame, K.info - 4, K.info + 26, 0, 1)} />
            </div>
          )}
          {/* 3. il appelle ailleurs */}
          {frame > K.call + 8 && (
            <div style={{ position: 'absolute', inset: 0, transform: `translateY(${(1 - callIn) * 844}px)` }}>
              <CallScreen secs={(frame - K.call) / 60} name="Autre menuiserie" initials="AM" connected={0} />
            </div>
          )}
          <Ripple at={K.call - 2} x={305} y={189} r={46} color="#9AA3B2" />
          <Touch x={touchX} y={touchY} o={clamp(touchO)} press={press} />
          {/* après : la même recherche, la même entreprise, présentée correctement */}
          {after > 0 && (
            <div style={{ position: 'absolute', inset: 0, clipPath: `inset(0 ${clamp(1 - ((lineX - (px - 195 * ps)) / (390 * ps))) * 100}% 0 0)` }}>
              <Search typed={1} res={1} after={1} focus={lerp(frame, K.same, K.same + 16, 0, 1)} other={0} press={0} />
              {/* le site mobile s'ouvre */}
              <div style={{ position: 'absolute', inset: 0, transform: `translateX(${(1 - siteIn) * 390}px)` }}><MenuiserieMobile scroll={mScroll} highlight={hl} /></div>
              {/* la page sociale vivante */}
              {profIn > 0 && (
                <div style={{ position: 'absolute', inset: 0, transform: `translateX(${(1 - profIn) * 390}px)` }}>
                  <ProfileScreen name="Menuiserie Exemple" sub="Menuisier · Doubs" initials="ME" avatarBg={M.dark} avatarFg={M.gold} tiles={TILES} reveal={reveal} />
                  <Notif at={K.visuels} text="Nouvelle publication" icon={IImage} out={K.reels - 4} />
                  <Notif at={K.reels} text="Nouveau Reel en ligne" icon={IFilm} out={K.coherent + 30} />
                </div>
              )}
              {/* comparaison : le site, en grand */}
              {toCompare > 0 && <div style={{ position: 'absolute', inset: 0, opacity: toCompare }}><MenuiserieMobile scroll={0} /></div>}
            </div>
          )}
        </Phone>
      )}

      {/* ligne de lumière de la bascule */}
      {sweep > 0 && sweep < 1 && (
        <>
          <div style={{ position: 'absolute', left: lineX - 160, top: 0, width: 320, height: 1920, background: 'linear-gradient(90deg, rgba(0,168,255,0) 0%, rgba(0,168,255,0.16) 50%, rgba(0,168,255,0) 100%)' }} />
          <div style={{ position: 'absolute', left: lineX - 3, top: 0, width: 6, height: 1920, background: `linear-gradient(180deg, rgba(0,168,255,0), ${C.light} 20%, #fff 50%, ${C.light} 80%, rgba(0,168,255,0))`, boxShadow: '0 0 30px 8px rgba(0,168,255,0.7)' }} />
        </>
      )}

      <Chip after={lerp(frame, K.after + 14, K.after + 26, 0, 1)} o={chipO} />

      {/* pastilles */}
      <Pill x={150} y={1150} size={34} at={K.services} out={K.page2 - 8} icon={IServices} label="Vos services" side={-1} float={1} />
      <Pill x={150} y={1245} size={34} at={K.horaires} out={K.page2 - 6} icon={IClock} label="Vos horaires" side={-1} float={2} />
      <Pill x={150} y={1340} size={34} at={K.bouton} out={K.page2 - 4} icon={IPhone} label="Bouton d'appel" side={-1} float={3} />
      <Pill x={217} y={1335} size={34} at={K.visuels} out={K.coherent - 6} icon={ISparkle} label="Visuels soignés" side={-1} float={1} />
      <Pill x={657} y={1335} size={34} at={K.reels} out={K.coherent - 4} icon={IFilm} label="Reels" side={1} float={2} />

      <DemoTag y={demoY} opacity={demoO} />

      {/* titres */}
      <Kinetic top={T} size={Z} out={K.nosite - 8} words={[{ t: 'Ce que trouvent', at: wf('s0.0') }, { t: 'vos futurs clients…', at: wf('s0:vos'), color: grey, br: true }]} />
      <Kinetic top={T} size={92} out={K.page - 6} words={[{ t: 'Pas', at: wf('s1.0') }, { t: 'de', at: wf('s1.1') }, { t: 'site.', at: wf('s1.2') }]} />
      <Kinetic top={T} size={Z} out={K.dark - 8} words={[{ t: 'Une page', at: wf('s2.0') }, { t: 'oubliée.', at: wf('s2:oubliee'), color: grey }]} />
      <Kinetic top={T} size={Z} out={K.hesite - 8} words={[{ t: 'Des photos sombres,', at: wf('s3:photos') }, { t: 'aucune info claire.', at: wf('s3:aucune'), color: grey, br: true }]} />
      <Kinetic top={T} size={Z} out={K.after - 4} words={[{ t: 'Le client hésite…', at: wf('s4:client') }, { t: 'et appelle ailleurs.', at: wf('s4:appelle'), color: grey, br: true }]} />
      <Kinetic top={T} size={Z} out={K.site - 8} glow words={[{ t: 'La même entreprise,', at: wf('s5:la') }, { t: 'avec WebPro Agency.', at: K.agency, color: C.blue, br: true }]} />
      <Kinetic top={T} size={Z} out={K.page2 - 8} glow words={[{ t: 'Un site', at: wf('s6:site') }, { t: 'moderne.', at: wf('s6:moderne'), color: C.blue }]} />
      <Kinetic top={T} size={Z} out={K.coherent - 8} glow words={[{ t: 'Une page', at: wf('s7.0') }, { t: 'qui vit.', at: wf('s7:vit'), color: C.blue }]} />
      <Kinetic top={T} size={Z} out={K.compare - 8} glow words={[{ t: 'Une image cohérente,', at: wf('s8:image') }, { t: 'du site aux réseaux.', at: wf('s8:site'), color: C.blue, br: true }]} />
      <Kinetic top={T} size={Z} out={K.change - 8} words={[{ t: 'Votre métier', at: wf('s9.0') }, { t: "n'a pas changé.", at: wf('s9:n'), color: grey, br: true }]} />
      <Kinetic top={T} size={Z} out={K.offer - 8} glow words={[{ t: 'Sa présentation', at: wf('s10:presentation') }, { t: 'change tout.', at: wf('s10:change'), color: C.blue, br: true }]} />
      <Kinetic top={T} size={Z} out={ec - 12} glow words={[{ t: 'Première maquette', at: wf('s11:premiere') }, { t: 'gratuite.', at: K.free, color: C.blue, br: true }]} />

      <OfferCard at={K.offer} free={K.free} out={ec - 14} />
      <EndCard at={ec} />
    </>
  );
};

export const X3: React.FC<{ safe?: boolean; cover?: string }> = ({ safe, cover }) => (
  <Shell tl={tlData as unknown as Timeline} safe={safe} cover={cover}><Scene /></Shell>
);
