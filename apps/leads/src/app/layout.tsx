import type { Metadata, Viewport } from "next";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import { Toaster } from "sonner";
import { TooltipProvider } from "@/components/ui/overlays";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Web Leads Intelligence", template: "%s · Web Leads" },
  description: "Espace de prospection privé.",
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = { themeColor: "#080b12", colorScheme: "dark" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${GeistSans.variable} ${GeistMono.variable} dark`}>
      <body className="font-sans">
        <TooltipProvider>{children}</TooltipProvider>
        <Toaster
          theme="dark"
          position="bottom-right"
          toastOptions={{ classNames: { toast: "!bg-elevated !border-line-strong !text-fg !text-[13px]", description: "!text-muted" } }}
        />
      </body>
    </html>
  );
}
