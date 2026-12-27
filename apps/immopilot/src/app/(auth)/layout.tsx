import { Logo } from "@/components/shell/logo";
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(480px,1fr)_minmax(0,1.1fr)]">
      <main className="flex flex-col bg-surface px-6 py-8 sm:px-12"><Logo /><div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">{children}</div></main>
      <aside className="relative hidden overflow-hidden bg-navy lg:flex lg:flex-col lg:justify-end lg:p-14">
        <svg viewBox="0 0 600 600" className="absolute inset-0 size-full" preserveAspectRatio="xMidYMid slice" aria-hidden><g fill="none" stroke="#fff" strokeOpacity=".07">{[0, 1, 2, 3, 4, 5, 6].map((i) => <path key={i} d={`M${-40 - i * 26} ${560 + i * 30} 300 ${90 + i * 62} ${640 + i * 26} ${560 + i * 30}`} />)}</g><path d="M300 90v372L-40 560Z" fill="#fff" fillOpacity=".025" /><path d="M300 90v372l340 98Z" fill="#3478F6" fillOpacity=".16" /></svg>
        <div className="relative max-w-md"><p className="text-3xl font-semibold text-white">Toute votre activité immobilière.<br />Un seul espace.</p><p className="mt-4 text-lg text-white/65">Clients, biens, mandats, visites et dossiers de vente, reliés entre eux.</p><p className="mt-10 border-t border-white/15 pt-4 text-sm text-white/50">PILOT IMMO · The intelligent real estate workspace</p></div>
      </aside>
    </div>
  );
}
