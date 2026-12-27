import type { Metadata } from "next";
import { Entete } from "@/components/site/entete";
import { FormuleProvider } from "@/components/site/formule";
import { Pied } from "@/components/site/pied";
import { Vue } from "@/components/site/vue";
export const metadata: Metadata = { robots: { index: true, follow: true } };
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return <FormuleProvider><div className="site bg-white"><a href="#contenu" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-navy focus:px-4 focus:py-3 focus:text-white">Aller au contenu</a><Entete /><main id="contenu" tabIndex={-1} className="outline-none">{children}</main><Pied /></div><Vue /></FormuleProvider>;
}
