import { defineConfig } from "astro/config";

// SITE_URL : adresse publique définitive (https://…). Tant qu'elle n'est pas donnée, aucune balise
// canonique n'est écrite : une adresse de préversion ne peut donc pas devenir l'adresse officielle.
export default defineConfig({
  site: process.env.SITE_URL || undefined,
  trailingSlash: "never",
  build: { format: "file", inlineStylesheets: "always" },
  image: { service: { entrypoint: "astro/assets/services/sharp", config: { avif: { effort: 3, chromaSubsampling: "4:2:0" } } } },
  devToolbar: { enabled: false },
});
