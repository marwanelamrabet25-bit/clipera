// Bruitages ElevenLabs (sound-generation), une génération par son, cache + registre des coûts.
import fs from 'node:fs';
const lib = JSON.parse(fs.readFileSync('data/sfx.json', 'utf8'));
const LEDGER = 'cache/sfx/ledger.json';
const ledger = fs.existsSync(LEDGER) ? JSON.parse(fs.readFileSync(LEDGER, 'utf8')) : { charged: 0, items: {} };
for (const [name, { d, p }] of Object.entries(lib)) {
  const out = `cache/sfx/${name}.mp3`;
  if (fs.existsSync(out)) { console.log('cache ', name); continue; }
  const res = await fetch('https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'xi-api-key': 'proxy-injected' },
    body: JSON.stringify({ text: p, duration_seconds: d, prompt_influence: 0.5 }),
  });
  if (!res.ok) { console.error('ERREUR', name, res.status, (await res.text()).slice(0, 300)); process.exit(1); }
  fs.writeFileSync(out, Buffer.from(await res.arrayBuffer()));
  const cost = Number(res.headers.get('character-cost') ?? 0);
  ledger.charged += cost; ledger.items[name] = { d, cost, prompt: p };
  fs.writeFileSync(LEDGER, JSON.stringify(ledger, null, 1));
  console.log('OK    ', name, 'coût', cost);
}
console.log('Total bruitages facturé :', ledger.charged);
