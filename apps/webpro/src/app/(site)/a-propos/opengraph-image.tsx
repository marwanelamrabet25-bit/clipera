import { ogImage, ogSize, ogContentType } from "@/lib/og";

export const alt = "WEBPRO AGENCY, agence digitale à Pierrefontaine-les-Varans, dans le Doubs";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return ogImage({ title: "Une agence digitale du Doubs.", subtitle: "Au service des professionnels de tout le département.", visual: "map" });
}
