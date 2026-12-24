import { ogImage, ogSize, ogContentType } from "@/lib/og";

export const alt = "Gestion des réseaux sociaux dans le Doubs, par WEBPRO AGENCY";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return ogImage({ title: "Gestion des réseaux\u00a0sociaux dans\u00a0le\u00a0Doubs.", subtitle: "Publications, visuels, vidéos et Reels.", visual: "formats" });
}
