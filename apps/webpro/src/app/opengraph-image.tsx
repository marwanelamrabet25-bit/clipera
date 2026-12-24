import { ogImage, ogSize, ogContentType } from "@/lib/og";

export const alt = "WEBPRO AGENCY, agence web à Pierrefontaine-les-Varans, dans le Doubs";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return ogImage({ title: "Votre présence en ligne, notre\u00a0métier.", subtitle: "Agence web dans le Doubs : sites internet et réseaux sociaux.", visual: "plan" });
}
