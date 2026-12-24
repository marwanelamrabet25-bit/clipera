import { ogImage, ogSize, ogContentType } from "@/lib/og";

export const alt = "Tarifs WEBPRO AGENCY : site internet, réseaux sociaux et WEBPRO PACK";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return ogImage({ title: "Des tarifs clairs, sans surprise.", visual: "prices" });
}
