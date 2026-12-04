// Voix off ElevenLabs avec timestamps. Une seule prise par phrase, cache par empreinte.
// La clé n'est jamais lue ici : le proxy de l'environnement l'injecte dans l'en-tête xi-api-key.
// Usage : node scripts/tts.mjs [v1 v2 ...] [--only v1:0] [--dry]
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const VOICE_ID = 'DbbNuBL7lf62XwY7arQb'; // Hugo from Paris
const MODEL_ID = 'eleven_v4';
const OUTPUT = 'mp3_44100_128';
const SETTINGS = { stability: 0.5, similarity_boost: 0.75, style: 0, use_speaker_boost: true };
const scripts = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/scripts.json'), 'utf8'));
const LEDGER = path.join(ROOT, 'cache/tts/ledger.json');
const ledger = fs.existsSync(LEDGER) ? JSON.parse(fs.readFileSync(LEDGER, 'utf8')) : { charged: 0, items: {} };

const args = process.argv.slice(2);
const dry = args.includes('--dry');
const onlyIdx = args.indexOf('--only');
const only = onlyIdx >= 0 ? args[onlyIdx + 1] : null;
const vids = args.filter((a, i) => /^v\d$/.test(a) && args[i - 1] !== '--only');
const targets = vids.length ? vids : Object.keys(scripts);

function keyFor(text) {
  return crypto.createHash('sha256').update(JSON.stringify({ text, VOICE_ID, MODEL_ID, OUTPUT, SETTINGS, lang: 'fr' })).digest('hex').slice(0, 20);
}

let pending = 0;
for (const v of targets) {
  for (const [i, text] of scripts[v].entries()) {
    if (only && only !== `${v}:${i}`) continue;
    const key = keyFor(text);
    const mp3 = path.join(ROOT, 'cache/tts', `${key}.mp3`);
    const json = path.join(ROOT, 'cache/tts', `${key}.json`);
    if (fs.existsSync(mp3) && fs.existsSync(json)) { console.log(`cache  ${v}:${i}  ${text}`); continue; }
    pending += text.length;
    if (dry) { console.log(`TODO   ${v}:${i}  (${text.length} car.) ${text}`); continue; }
    const url = `https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}/with-timestamps?output_format=${OUTPUT}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'xi-api-key': 'proxy-injected' },
      body: JSON.stringify({ text, model_id: MODEL_ID, language_code: 'fr', voice_settings: SETTINGS }),
    });
    const cost = res.headers.get('character-cost') ?? res.headers.get('x-character-count');
    if (!res.ok) {
      console.error(`ERREUR ${v}:${i} HTTP ${res.status}: ${(await res.text()).slice(0, 500)}`);
      process.exit(1);
    }
    const data = await res.json();
    fs.writeFileSync(mp3, Buffer.from(data.audio_base64, 'base64'));
    delete data.audio_base64;
    data.meta = { video: v, index: i, text, voice: VOICE_ID, model: MODEL_ID, cost, at: new Date().toISOString() };
    fs.writeFileSync(json, JSON.stringify(data));
    ledger.charged += Number(cost ?? text.length);
    ledger.items[key] = { v, i, cost };
    fs.writeFileSync(LEDGER, JSON.stringify(ledger, null, 1));
    console.log(`OK     ${v}:${i}  coût=${cost}  ${text}`);
  }
}
console.log(dry ? `À générer : ${pending} caractères` : `Total facturé depuis le début : ${ledger.charged}`);
