import type { ReactNode } from "react";
import type { SectionTexte } from "@/components/site/texte";
export type Article = {
  slug: string; titre: string; /** Titre affiché dans Google, 60 signes environ. */ seo: string; description: string; theme: string; publie: string; misAJour?: string; /** Temps de lecture, en minutes. */ minutes: number;
  intro: ReactNode; sections: SectionTexte[]; /** Ce que l'article ne dit pas, ou ses limites. */ reserve?: string; sources: { titre: string; href: string }[];
};
