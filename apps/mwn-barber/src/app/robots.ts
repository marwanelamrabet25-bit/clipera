import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: "*", allow: "/reserver", disallow: ["/admin", "/reservation", "/api"] }] };
}
