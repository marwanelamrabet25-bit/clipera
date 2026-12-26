import Link from "next/link";
import { Logo } from "@/components/shell/logo";
export default function NotFound() {
  return <main className="grid min-h-dvh place-items-center px-6"><div className="text-center"><Logo className="mb-8 justify-center" /><h1 className="text-xl font-semibold text-navy">Cette page n’existe pas</h1><p className="mt-1 text-muted">Le lien est incomplet ou n’est plus valable.</p><Link href="/tableau-de-bord" className="mt-5 inline-block font-medium text-brand-ink">Ouvrir mon espace</Link></div></main>;
}
