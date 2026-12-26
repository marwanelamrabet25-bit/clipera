import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return { id: "/", name: "IMMOPILOT", short_name: "IMMOPILOT", description: "Toute votre activité immobilière. Un seul espace.", lang: "fr", start_url: "/tableau-de-bord", scope: "/", display: "standalone", background_color: "#F7F9FC", theme_color: "#ffffff", categories: ["business", "productivity"],
    icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }, { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" }, { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }],
    shortcuts: [{ name: "Agenda", url: "/agenda" }, { name: "Clients", url: "/clients" }, { name: "Assistant", url: "/assistant" }] };
}
