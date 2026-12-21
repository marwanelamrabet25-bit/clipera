// Génère les icônes de l'application (écran d'accueil iPhone, PWA, onglet) à partir du logo officiel.
// Le logo est utilisé tel qu'il a été fourni : fond blanc d'origine, aucune retouche des lettres,
// des couleurs ou des proportions — seulement un redimensionnement proportionnel.
// Source : public/brand/logo.webp (version recadrée de la marge blanche de public/brand/logo-original.png).
import sharp from "sharp";
import { existsSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const logo = ["logo.svg", "logo.webp", "logo.png"].map((f) => path.join(root, "public/brand", f)).find(existsSync);
if (!logo) {
  console.error("Logo officiel absent de public/brand/ : dépose-le avant de générer les icônes.");
  process.exit(1);
}
const out = (f) => path.join(root, "public/icons", f);
const WHITE = { r: 255, g: 255, b: 255, alpha: 1 };

async function icon(size, file, scale = 0.92) {
  const inner = Math.round(size * scale);
  const mark = await sharp(logo).resize(inner, inner, { fit: "inside", background: WHITE }).flatten({ background: WHITE }).png().toBuffer();
  await sharp({ create: { width: size, height: size, channels: 4, background: WHITE } })
    .composite([{ input: mark, gravity: "center" }])
    .flatten({ background: WHITE })
    .png()
    .toFile(out(file));
}

await icon(512, "icon-512.png");
await icon(512, "icon-maskable-512.png", 0.78); // zone de sécurité des icônes « maskable »
await icon(192, "icon-192.png");
await icon(180, "apple-touch-icon.png");
await icon(32, "favicon-32.png", 1);
console.log(`Icônes générées depuis ${path.basename(logo)}`);
