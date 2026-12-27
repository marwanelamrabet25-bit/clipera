import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "PILOT IMMO", template: "%s · PILOT IMMO" }, applicationName: "PILOT IMMO",
  description: "Toute votre activité immobilière. Un seul espace.", robots: { index: false, follow: false }, formatDetection: { telephone: false },
  appleWebApp: { capable: true, title: "PILOT IMMO", statusBarStyle: "default" }, icons: { icon: "/icons/icon.svg", apple: "/icons/apple-touch-icon.png" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="fr" className={`${GeistSans.variable} ${GeistMono.variable}`}><body>{children}</body></html>;
}
