import { ogImage, ogSize, ogContentType } from "@/lib/og";
import { formatPrice, offerById } from "@/config/offers";

export const alt = "Création de sites\u00a0internet dans le Doubs, par WEBPRO AGENCY";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return ogImage({ title: "Création de sites\u00a0internet dans\u00a0le\u00a0Doubs.", subtitle: `${formatPrice(offerById("site").billing[0].amount)}, en paiement unique.`, visual: "plan" });
}
