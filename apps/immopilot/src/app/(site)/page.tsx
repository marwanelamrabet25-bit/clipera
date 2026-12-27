import { Accueil } from "@/components/site/accueil";
import { SEO } from "@/content/accueil";
import { metadonnees } from "@/lib/seo";
export const metadata = metadonnees({ ...SEO, chemin: "/" });
export default function Page() { return <Accueil />; }
