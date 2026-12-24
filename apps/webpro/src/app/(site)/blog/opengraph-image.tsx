import { ogSheet, ogSize, ogContentType } from "@/lib/og";

export const alt = "Conseils de WEBPRO AGENCY pour votre présence en ligne";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return ogSheet({ title: "Des conseils clairs pour votre présence en ligne.", note: "Site internet, Google, réseaux sociaux", tone: "paper" });
}
