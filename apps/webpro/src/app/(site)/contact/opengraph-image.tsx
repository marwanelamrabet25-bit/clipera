import { ogSheet, ogSize, ogContentType } from "@/lib/og";

export const alt = "Contacter WEBPRO AGENCY au 07 68 35 50 56";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return ogSheet({ title: "Parlons de votre projet.", tone: "electric" });
}
