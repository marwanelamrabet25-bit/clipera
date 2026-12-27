"use client";
import { useEffect, useRef, useState } from "react";
import { Brain, CalendarDays, FolderClosed, MessageSquare, NotebookPen, Paperclip } from "lucide-react";
import { accueil } from "@/content/accueil";
import { cn } from "@/lib/utils";
/** Place de chaque réponse dans la colonne de droite : volontairement en désordre, les lignes se croisent. */
const PLACE = [2, 4, 5, 0, 3, 1], ICONES = [NotebookPen, Brain, MessageSquare, FolderClosed, Paperclip, CalendarDays], H = 76;
export function Croisements() {
  const { lignes } = accueil.probleme; const [vu, setVu] = useState(true); const [actif, setActif] = useState<number | null>(null); const boite = useRef<HTMLDivElement>(null);
  useEffect(() => { const e = boite.current; if (!e || window.matchMedia("(prefers-reduced-motion: reduce)").matches || e.getBoundingClientRect().top < window.innerHeight) return; setVu(false); const o = new IntersectionObserver(([x]) => { if (x.isIntersecting) { setVu(true); o.disconnect(); } }, { threshold: 0.35 }); o.observe(e); return () => o.disconnect(); }, []);
  const droite = PLACE.map((_, y) => PLACE.indexOf(y)); const y = (i: number) => (i + 0.5) * H; const sur = (i: number) => ({ onMouseEnter: () => setActif(i), onMouseLeave: () => setActif(null) }); const terne = (i: number) => actif !== null && actif !== i;
  return (
    <>
      <div ref={boite} className="hidden grid-cols-[minmax(0,1.15fr)_minmax(8rem,0.9fr)_minmax(0,1fr)] lg:grid" aria-hidden>
        <ul>{lignes.map((l, i) => <li key={l.question} {...sur(i)} style={{ height: H }} className={cn("flex cursor-default items-center text-[1.3125rem] font-medium leading-7 tracking-[-0.015em] text-navy transition-opacity", terne(i) && "opacity-35")}>{l.question}</li>)}</ul>
        <svg viewBox={`0 0 100 ${H * 6}`} preserveAspectRatio="none" className="h-full w-full overflow-visible transition-[clip-path] duration-[1400ms] ease-out" style={{ height: H * 6, clipPath: vu ? "inset(0 -3% 0 -3%)" : "inset(0 103% 0 -3%)" }}>
          {lignes.map((l, i) => <path key={l.question} d={`M-2 ${y(i)}C46 ${y(i)} 54 ${y(PLACE[i])} 102 ${y(PLACE[i])}`} fill="none" vectorEffect="non-scaling-stroke" className="transition-[stroke,opacity] duration-150" stroke={actif === i ? "#3478F6" : "#c9d0db"} strokeWidth={actif === i ? 2 : 1.5} opacity={terne(i) ? 0.4 : 1} />)}
        </svg>
        <ul className="pl-3">{droite.map((i) => { const Icone = ICONES[i]; return <li key={i} {...sur(i)} style={{ height: H }} className={cn("flex cursor-default items-center gap-3 text-corps text-ink-2 transition-opacity", terne(i) && "opacity-35")}><Icone className={cn("size-5 shrink-0 text-muted transition-colors", actif === i && "text-brand")} strokeWidth={1.6} />{lignes[i].lieu}</li>; })}</ul>
      </div>
      <ul className="border-t border-line lg:sr-only">{lignes.map((l, i) => { const Icone = ICONES[i]; return <li key={l.question} className="border-b border-line py-4"><p className="text-[1.125rem] font-medium leading-6 tracking-[-0.01em] text-navy">{l.question}</p><p className="mt-1.5 flex items-center gap-2 text-base text-muted"><Icone className="size-4 shrink-0" strokeWidth={1.7} aria-hidden />{l.lieu}</p></li>; })}</ul>
    </>
  );
}
