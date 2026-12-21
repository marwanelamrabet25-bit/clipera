import type { NextConfig } from "next";
import { existsSync } from "node:fs";
import path from "node:path";

// Logo officiel : détecté automatiquement s'il a été déposé dans public/brand/.
const logo = ["logo.svg", "logo.webp", "logo.png"].find((f) => existsSync(path.join(__dirname, "public/brand", f)));

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_BRAND_LOGO: logo ? `/brand/${logo}` : "" },
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Pages privées et liens personnels : jamais mis en cache ni indexés.
      { source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      { source: "/reservation/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }, { key: "Cache-Control", value: "private, no-store" }] },
    ];
  },
};

export default nextConfig;
