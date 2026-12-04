// Génère des lignes de niveau (style relief du Haut-Doubs : plateaux étagés, vallées orientées SO-NE)
// par marching squares sur un bruit fractal déterministe. Sortie : data/topo.json (chemins SVG).
import fs from 'node:fs';

function mulberry32(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function makeNoise(seed) {
  const r = mulberry32(seed); const p = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  const perm = [...p, ...p];
  const grad = (h, x, y) => { const a = (h / 256) * Math.PI * 2; return Math.cos(a) * x + Math.sin(a) * y; };
  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  return (x, y) => {
    const X = Math.floor(x) & 255, Y = Math.floor(y) & 255; x -= Math.floor(x); y -= Math.floor(y);
    const u = fade(x), v = fade(y);
    const aa = perm[perm[X] + Y], ab = perm[perm[X] + Y + 1], ba = perm[perm[X + 1] + Y], bb = perm[perm[X + 1] + Y + 1];
    const l1 = grad(aa, x, y) + u * (grad(ba, x - 1, y) - grad(aa, x, y));
    const l2 = grad(ab, x, y - 1) + u * (grad(bb, x - 1, y - 1) - grad(ab, x, y - 1));
    return l1 + v * (l2 - l1);
  };
}

function field(W, H, step, seed) {
  const n = makeNoise(seed); const cols = Math.ceil(W / step) + 1, rows = Math.ceil(H / step) + 1;
  const g = new Float32Array(cols * rows);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = i * step, y = j * step;
    // axe des plis jurassiens : rotation ~35°
    const a = -0.6, xr = x * Math.cos(a) - y * Math.sin(a), yr = x * Math.sin(a) + y * Math.cos(a);
    let h = 0, amp = 1, f = 1 / 520;
    for (let o = 0; o < 5; o++) { h += amp * n(xr * f * (o === 0 ? 0.55 : 1), yr * f * (o === 0 ? 1.6 : 1)); amp *= 0.5; f *= 2.05; }
    // plateaux étagés : légère terrasse
    const t = h * 6; h = (Math.floor(t) + Math.pow(t - Math.floor(t), 1.6)) / 6;
    g[j * cols + i] = h;
  }
  return { g, cols, rows };
}

function contours({ g, cols, rows }, step, level) {
  const segs = [];
  const v = (i, j) => g[j * cols + i];
  const lerp = (a, b) => (level - a) / (b - a);
  for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) {
    const a = v(i, j), b = v(i + 1, j), c = v(i + 1, j + 1), d = v(i, j + 1);
    const idx = (a > level ? 8 : 0) | (b > level ? 4 : 0) | (c > level ? 2 : 0) | (d > level ? 1 : 0);
    if (idx === 0 || idx === 15) continue;
    const x = i * step, y = j * step;
    const top = [x + lerp(a, b) * step, y], right = [x + step, y + lerp(b, c) * step];
    const bottom = [x + lerp(d, c) * step, y + step], left = [x, y + lerp(a, d) * step];
    const map = { 1: [[left, bottom]], 2: [[bottom, right]], 3: [[left, right]], 4: [[top, right]], 5: [[left, top], [bottom, right]], 6: [[top, bottom]], 7: [[left, top]], 8: [[left, top]], 9: [[top, bottom]], 10: [[left, bottom], [top, right]], 11: [[top, right]], 12: [[left, right]], 13: [[bottom, right]], 14: [[left, bottom]] };
    for (const s of map[idx]) segs.push(s);
  }
  // chaînage des segments en polylignes
  const key = (p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
  const adj = new Map();
  segs.forEach((s, k) => { for (const e of [0, 1]) { const kk = key(s[e]); if (!adj.has(kk)) adj.set(kk, []); adj.get(kk).push(k); } });
  const used = new Uint8Array(segs.length); const lines = [];
  for (let k = 0; k < segs.length; k++) {
    if (used[k]) continue; used[k] = 1; const line = [segs[k][0], segs[k][1]];
    for (const dir of [1, 0]) {
      let grow = true;
      while (grow) {
        grow = false; const end = dir ? line[line.length - 1] : line[0];
        for (const m of adj.get(key(end)) || []) {
          if (used[m]) continue; used[m] = 1; const s = segs[m];
          const nxt = key(s[0]) === key(end) ? s[1] : s[0];
          dir ? line.push(nxt) : line.unshift(nxt); grow = true; break;
        }
      }
    }
    if (line.length > 6) lines.push(line);
  }
  return lines;
}

function toPath(line) {
  // lissage Catmull-Rom → Bézier, avec décimation
  const p = line.filter((_, i) => i % 2 === 0 || i === line.length - 1);
  let d = `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`;
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[i - 1] || p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d;
}

const out = {};
for (const [name, W, H, seed, levels] of [['far', 1500, 2500, 7, 22], ['near', 1700, 2700, 23, 9]]) {
  const step = 14; const f = field(W, H, step, seed);
  let min = Infinity, max = -Infinity; for (const x of f.g) { min = Math.min(min, x); max = Math.max(max, x); }
  const paths = [];
  for (let l = 1; l < levels; l++) {
    const level = min + ((max - min) * l) / levels;
    for (const line of contours(f, step, level)) paths.push({ d: toPath(line), l: l / levels, len: line.length * step * 0.8 });
  }
  out[name] = { W, H, paths };
  console.log(name, paths.length, 'chemins');
}
fs.writeFileSync('data/topo.json', JSON.stringify(out));
console.log('taille', (fs.statSync('data/topo.json').size / 1024).toFixed(0), 'Ko');
