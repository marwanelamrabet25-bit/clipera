import { notFound } from "next/navigation";
import { Accueil } from "@/components/site/accueil";
import { EXPERIENCE } from "@/content/experience";
export { metadata } from "../../page";
/** Les versions de l'accueil, préparées à l'avance. Le visiteur reste sur « / » : voir src/proxy.ts. */
export const dynamicParams = false;
export const generateStaticParams = () => EXPERIENCE.variantes.map((v) => ({ version: v.id }));
export default async function Page({ params }: { params: Promise<{ version: string }> }) { const { version } = await params; const v = EXPERIENCE.variantes.find((x) => x.id === version); return v ? <Accueil version={v} /> : notFound(); }
