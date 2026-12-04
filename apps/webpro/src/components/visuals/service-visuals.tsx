import type { CSSProperties } from "react";
import { BrowserFrame, PhoneFrame } from "./frames";
import { WirePhone, WirePost, WireReel, WireSite, type PostKind, type WireThemeName } from "./wire";

/** 01 — Sites : du plan (zones pointillées) à la page structurée, qui défile au survol. */
export function WebVisual() {
  return (
    <div className="group relative pt-10 pl-6 sm:pt-14 sm:pl-14">
      {/* Maquette filaire en arrière-plan */}
      <div
        data-reveal="fade"
        aria-hidden
        className="absolute top-0 left-0 w-[78%] rounded-[10px] border border-dashed border-line-strong p-4 sm:p-6"
      >
        <div className="flex items-center justify-between">
          <span className="h-2 w-16 rounded-full bg-paper/15" />
          <span className="flex gap-2">
            <span className="h-2 w-8 rounded-full bg-paper/10" />
            <span className="h-2 w-8 rounded-full bg-paper/10" />
            <span className="h-2 w-10 rounded-full bg-electric/50" />
          </span>
        </div>
        <div className="mt-6 grid grid-cols-5 gap-3">
          <div className="col-span-3 space-y-2">
            <span className="block h-4 w-[90%] rounded-sm bg-paper/12" />
            <span className="block h-4 w-[70%] rounded-sm bg-paper/12" />
            <span className="block h-2 w-[60%] rounded-full bg-paper/8" />
          </div>
          <div className="col-span-2 aspect-[4/5] rounded-sm border border-line-strong" />
        </div>
        <p className="t-label mt-4 text-slate">Structure</p>
      </div>
      <div data-reveal style={{ "--d": 150 } as CSSProperties} className="relative">
        <BrowserFrame label="votre-site.fr" ariaLabel="Illustration : maquette filaire d'une page de site vitrine, qui défile au survol" scroll>
          <WireSite theme="night" long />
        </BrowserFrame>
      </div>
      <div
        data-reveal
        style={{ "--d": 300 } as CSSProperties}
        className="absolute -right-2 -bottom-10 w-[26%] sm:right-6 sm:w-[22%]"
      >
        <PhoneFrame ariaLabel="Illustration : la version mobile">
          <WirePhone theme="night" />
        </PhoneFrame>
      </div>
      <p className="t-label mt-14 hidden max-w-[60%] text-slate lg:block">Survolez l&apos;écran pour parcourir la page</p>
    </div>
  );
}

/** Fil cohérent : même univers, formats variés. */
const feed: PostKind[] = ["orbit", "quote", "reel", "stat", "glow", "carousel", "reel", "orbit", "quote"];

const plan: { day: string; items: { t: string; c: string }[] }[] = [
  { day: "Lun", items: [{ t: "Coulisses", c: "bg-paper/10" }] },
  { day: "Mar", items: [{ t: "Nouveauté", c: "bg-electric/80 text-ink" }] },
  { day: "Mer", items: [] },
  { day: "Jeu", items: [{ t: "Reel", c: "bg-glow/80 text-ink" }] },
  { day: "Ven", items: [{ t: "Offre", c: "bg-paper/10" }] },
  { day: "Sam", items: [{ t: "Story", c: "bg-paper/10" }] },
  { day: "Dim", items: [] },
];

/** 02 — Réseaux sociaux : un fil cohérent + un calendrier de publication. */
export function SocialVisual() {
  return (
    <div className="relative grid grid-cols-12 items-end gap-4">
      <div data-reveal className="col-span-7 sm:col-span-6">
        <div className="rounded-[2rem] border-[5px] border-[#1b2230] bg-[#0d1118] p-3 shadow-[0_50px_100px_-30px_rgba(0,0,0,0.95)] ring-1 ring-paper/10">
          <div className="flex items-center gap-3 px-1 pt-3 pb-4">
            <span className="size-9 rounded-full bg-[conic-gradient(from_200deg,#087BFF,#00A8FF,#F7F9FC,#087BFF)] p-[2px]">
              <span className="block size-full rounded-full bg-ink-2" />
            </span>
            <span>
              <span className="block text-[0.8rem] font-semibold text-paper">Fil d&apos;actualité</span>
              <span className="block font-mono text-[0.75rem] text-slate">aperçu schématique</span>
            </span>
          </div>
          <div className="grid grid-cols-3 gap-[3px] overflow-hidden rounded-[0.9rem]">
            {feed.map((kind, i) => (
              <div key={i} className="relative aspect-square">
                <WirePost kind={kind} theme={i % 4 === 1 ? "paper" : "night"} />
              </div>
            ))}
          </div>
        </div>
      </div>
      <div data-reveal style={{ "--d": 200 } as CSSProperties} className="col-span-5 mb-8 sm:col-span-6 sm:mb-16">
        <div className="rounded-[8px] border border-line bg-ink-2 p-3 shadow-2xl shadow-black/60 sm:p-5">
          <p className="t-label flex items-center justify-between gap-2 text-mist">
            <span>
              Calendrier<span className="hidden xl:inline"> éditorial</span>
            </span>
            <span className="hidden text-slate xl:inline">sem. 46</span>
          </p>
          <ul className="mt-4 grid gap-1.5">
            {plan.map((d) => (
              <li key={d.day} className="grid grid-cols-[2.2rem_1fr] items-center gap-2 border-t border-line pt-1.5">
                <span className="font-mono text-[0.75rem] text-slate">{d.day}</span>
                <span className="flex min-h-6 gap-1.5">
                  {d.items.map((it) => (
                    <span key={it.t} className={`rounded-[3px] px-2 py-1 text-[0.75rem] leading-none font-semibold ${it.c}`}>
                      {it.t}
                    </span>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

const reels: { theme: WireThemeName; shape: "circle" | "orbit" | "bars"; t: string; p: number }[] = [
  { theme: "night", shape: "orbit", t: "0:12", p: 0.7 },
  { theme: "sand", shape: "circle", t: "0:28", p: 0.3 },
  { theme: "paper", shape: "bars", t: "0:20", p: 0.55 },
  { theme: "sage", shape: "circle", t: "0:15", p: 0.85 },
];

/** 03 — Contenus : formats verticaux + timeline de montage. */
export function ContentVisual() {
  return (
    <div className="relative">
      <div className="grid grid-cols-4 items-start gap-2 sm:gap-4">
        {reels.map((r, i) => (
          <figure
            key={r.theme}
            data-reveal
            style={
              {
                "--d": i * 110,
                marginTop: i % 2 ? "2.5rem" : 0,
              } as CSSProperties
            }
            className="relative"
          >
            <div aria-hidden className="relative aspect-[9/16] overflow-hidden rounded-[10px] ring-1 ring-paper/10 shadow-[0_30px_60px_-30px_rgba(0,0,0,0.9)]">
              <WireReel theme={r.theme} shape={r.shape} progress={r.p} />
            </div>
            <figcaption className="mt-2 flex justify-between font-mono text-[0.75rem] text-slate">
              <span>9:16</span>
              <span>{r.t}</span>
            </figcaption>
          </figure>
        ))}
      </div>
      {/* Timeline de montage */}
      <div data-reveal="fade" className="mt-8 rounded-[6px] border border-line bg-ink-2 p-3 sm:p-4" aria-hidden>
        <div className="flex justify-between font-mono text-[0.75rem] text-slate">
          <span>00:00</span>
          <span>00:05</span>
          <span>00:10</span>
          <span>00:15</span>
        </div>
        <div className="relative mt-2 grid gap-1.5 overflow-x-clip">
          <div className="flex h-5 gap-1">
            <span className="w-[28%] rounded-[2px] bg-electric/70" />
            <span className="w-[22%] rounded-[2px] bg-electric/45" />
            <span className="w-[34%] rounded-[2px] bg-electric/70" />
            <span className="w-[16%] rounded-[2px] bg-electric/45" />
          </div>
          <div className="flex h-3 gap-1">
            <span className="ml-[8%] w-[30%] rounded-[2px] bg-paper/25" />
            <span className="ml-[12%] w-[26%] rounded-[2px] bg-paper/25" />
          </div>
          <div className="h-3 rounded-[2px] bg-[repeating-linear-gradient(90deg,rgba(183,192,206,.35)_0_2px,transparent_2px_5px)] opacity-60" />
          <span aria-hidden className="playhead absolute inset-x-0 -top-1 -bottom-1">
            <span className="absolute inset-y-0 left-0 w-px bg-glow shadow-[0_0_8px_#00A8FF]" />
          </span>
        </div>
      </div>
    </div>
  );
}
