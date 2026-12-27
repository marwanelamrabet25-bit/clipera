/* Image d'aperçu des liens partagés (1200 × 630) : public/partage.png. À refaire après une nouvelle série de captures : node scripts/vitrine/partage.mjs */
import { readFileSync, statSync } from "node:fs"; import { createRequire } from "node:module"; import { resolve } from "node:path";
const pw = () => { for (const de of [import.meta.url, "/"]) try { return createRequire(de)("playwright"); } catch { /* suivant */ } throw new Error("Playwright est requis : npm i -g playwright"); };
const { chromium } = pw(); const c = JSON.parse(readFileSync("src/content/captures.json", "utf8"))["tableau-de-bord"]; const b64 = (f) => readFileSync(resolve(f)).toString("base64");
const police = (poids, nom) => `@font-face{font-family:Geist;font-weight:${poids};src:url(data:font/woff2;base64,${b64(`node_modules/geist/dist/fonts/geist-sans/Geist-${nom}.woff2`)})}`;
const html = `<!doctype html><style>${police(500, "Medium")}${police(600, "SemiBold")}
*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;overflow:hidden;background:#F7F9FC;font-family:Geist;color:#101828;position:relative}
.t{position:absolute;left:72px;top:64px;width:500px}.m{display:flex;align-items:center;gap:16px;font-weight:600;font-size:28px;letter-spacing:.02em}.m svg{width:52px;height:52px}
h1{font-weight:600;font-size:66px;line-height:70px;letter-spacing:-.035em;margin-top:92px}p{font-weight:500;font-size:27px;line-height:38px;color:#475467;margin-top:28px;letter-spacing:-.01em}
.e{position:absolute;left:610px;top:76px;width:1180px;border-radius:14px;overflow:hidden;box-shadow:0 0 0 1px rgb(16 24 40/.1),0 32px 64px -20px rgb(16 24 40/.28)}.e img{display:block;width:100%}</style>
<div class="t"><div class="m">${readFileSync("public/icons/icon.svg", "utf8")}PILOT IMMO</div><h1>Gardez le fil de chaque dossier.</h1><p>Le logiciel immobilier des agents et des petites agences.</p></div>
<div class="e"><img src="data:image/avif;base64,${b64(`public/captures/tableau-de-bord-${c.hash}-2400.avif`)}"></div>`;
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 630 } }); await p.setContent(html, { waitUntil: "load" }); await p.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())])); await p.screenshot({ path: "public/partage.png" }); await b.close(); console.log(`public/partage.png : ${Math.round(statSync("public/partage.png").size / 1024)} Ko`);
