import { PROPERTY_TYPE, label } from "./constants";
type P = { title?: string | null; type: string; city: string };
export const propertyName = (p: P | null | undefined) => (p ? p.title || `${label(PROPERTY_TYPE, p.type)} — ${p.city}` : "");
/** Avec la ville, quand le titre ne la contient pas déjà. */
export const propertyFull = (p: P | null | undefined) => (!p ? "" : p.title && !p.title.toLowerCase().includes(p.city.toLowerCase()) ? `${p.title}, ${p.city}` : propertyName(p));
