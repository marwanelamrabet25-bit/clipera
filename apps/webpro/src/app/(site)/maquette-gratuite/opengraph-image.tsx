import { ogImage, ogSize, ogContentType } from "@/lib/og";

export const alt = "Demander une première maquette gratuite de votre site internet à WEBPRO AGENCY";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return ogImage({ title: "Une première maquette de\u00a0votre site, gratuite.", subtitle: "Pour voir avant de vous décider.", visual: "plan" });
}
