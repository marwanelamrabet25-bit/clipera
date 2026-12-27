import { crm } from "./crm";
import { mandats } from "./mandats";
import type { Article } from "./types";
import { visite } from "./visite";
/** Les articles publiés, du plus récent au plus ancien. La ligne éditoriale est dans docs/STRATEGIE_EDITORIALE.md. */
export const ARTICLES: Article[] = [visite, mandats, crm];
export const trouver = (slug: string) => ARTICLES.find((a) => a.slug === slug);
