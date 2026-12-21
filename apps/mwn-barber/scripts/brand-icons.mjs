// Génère les icônes de l'application (écran d'accueil iPhone, PWA, onglet).
// - Si le logo officiel est présent dans public/brand/ (logo.png, logo.svg ou logo.webp), il est centré
//   sur fond noir, sans déformation (redimensionnement proportionnel).
// - Sinon, une icône provisoire neutre est produite (fond noir et rappel rouge/blanc/bleu), à remplacer.
import sharp from "sharp";
import { existsSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const logo = ["logo.png", "logo.svg", "logo.webp"].map((f) => path.join(root, "public/brand", f)).find(existsSync);
const out = (f) => path.join(root, "public/icons", f);
const BG = { r: 10, g: 10, b: 11, alpha: 1 };

async function icon(size, file) {
  const canvas = sharp({ create: { width: size, height: size, channels: 4, background: BG } });
  if (logo) {
    const inner = Math.round(size * 0.72);
    const mark = await sharp(logo).resize(inner, inner, { fit: "inside" }).png().toBuffer();
    await canvas.composite([{ input: mark, gravity: "center" }]).png().toFile(out(file));
  } else {
    const w = Math.round(size * 0.42), h = Math.max(2, Math.round(size * 0.035));
    const seg = Math.round(w / 3);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
      <g transform="translate(${(size - seg * 3) / 2}, ${(size - h) / 2})">
        <rect width="${seg}" height="${h}" fill="#e5484d"/>
        <rect x="${seg}" width="${seg}" height="${h}" fill="#f3f3f0"/>
        <rect x="${seg * 2}" width="${seg}" height="${h}" fill="#4a83f7"/>
      </g></svg>`;
    await canvas.composite([{ input: Buffer.from(svg) }]).png().toFile(out(file));
  }
}

await icon(512, "icon-512.png");
await icon(192, "icon-192.png");
await icon(180, "apple-touch-icon.png");
await icon(32, "favicon-32.png");
console.log(logo ? `Icônes générées depuis ${path.basename(logo)}` : "Icônes provisoires générées (logo officiel absent de public/brand/)");
