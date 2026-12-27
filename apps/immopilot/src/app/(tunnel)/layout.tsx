import Link from "next/link";
import { Vue } from "@/components/site/vue";
/** Le parcours d'inscription : rien d'autre à l'écran que l'étape en cours. */
export default function TunnelLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="site flex min-h-dvh flex-col bg-white">{children}
      <footer className="border-t border-line bg-white"><nav aria-label="Informations légales" className="mx-auto flex max-w-[77.5rem] flex-wrap gap-x-6 px-5 py-4 text-[0.9375rem] text-muted lg:px-10">{[["/conditions", "Conditions générales"], ["/confidentialite", "Confidentialité"], ["/mentions-legales", "Mentions légales"]].map(([h, l]) => <Link key={h} href={h} className="inline-flex min-h-8 items-center hover:text-ink">{l}</Link>)}</nav></footer><Vue />
    </div>
  );
}
