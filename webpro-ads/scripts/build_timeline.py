"""Construit la timeline de chaque vidéo à partir des timestamps réels ElevenLabs.
- découpe la prise en phrases (texte du script), ajoute des respirations dans les silences réels (minimum d'énergie),
- décale les timings de mots en conséquence, écrit build/voice/vN.wav (48 kHz) et data/timeline/vN.json,
- résout les repères (cues) des bruitages et des événements visuels sur les mots.
Usage : python3 scripts/build_timeline.py [v1 ...]"""
import json, subprocess, sys, re, unicodedata, numpy as np
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
SR = 48000; FPS = 60
scripts = json.loads((ROOT/'data/scripts.json').read_text())
pacing = json.loads((ROOT/'data/pacing.json').read_text())

def norm(s): return unicodedata.normalize('NFD', s.lower()).encode('ascii','ignore').decode()
def is_punct(t): return re.fullmatch(r'[\W_]+', t) is not None

def decode(path):
    raw = subprocess.run(['ffmpeg','-v','error','-i',str(path),'-ac','1','-ar',str(SR),'-f','f32le','-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()

def build(v):
    take = json.loads((ROOT/f'cache/tts/{v}.json').read_text())
    words = [dict(t=w['text'], s=float(w['start']), e=float(w['end'])) for w in take['words']]
    # rattacher les mots aux phrases
    sents, k = [], 0
    for si, text in enumerate(scripts[v]):
        toks = text.split(' ')
        idx = list(range(k, k+len(toks)))
        assert [words[i]['t'] for i in idx] == toks, (v, si, toks, [words[i]['t'] for i in idx])
        sents.append(dict(text=text, idx=idx)); k += len(toks)
    assert k == len(words)
    def ref(a):
        m = re.fullmatch(r's(\d+)\.(-?\d+)', a); s = sents[int(m.group(1))]; return s['idx'][int(m.group(2))]
    audio = decode(ROOT/f'cache/tts/{v}.mp3')
    hop = int(0.01*SR); rms = np.sqrt(np.convolve(audio**2, np.ones(2*hop)/(2*hop), 'same'))
    cfg = pacing[v]
    # points de coupe
    cuts = []
    for a, add in cfg['pauses']:
        i = ref(a)
        j = i
        while j >= 0 and is_punct(words[j]['t']): j -= 1  # dernier vrai mot
        nxt = i+1
        while nxt < len(words) and is_punct(words[nxt]['t']): nxt += 1
        lo = words[j]['e'] - 0.25 if j >= 0 else 0
        lo = max(lo, words[j]['s'] + 0.05)
        hi = words[nxt]['s'] if nxt < len(words) else len(audio)/SR
        if hi - lo < 0.02: hi = lo + 0.02
        a0, a1 = int(lo*SR), int(hi*SR)
        c = a0 + int(np.argmin(rms[a0:a1])) if a1 > a0 else a0
        cuts.append((c, add, i))
    cuts.sort()
    # assemblage avec silences (fondu 6 ms de part et d'autre)
    pieces, prev, shifts = [np.zeros(int(cfg['lead']*SR), np.float32)], 0, []
    fade = int(0.006*SR)
    total_add = cfg['lead']
    for c, add, i in cuts:
        seg = audio[prev:c].copy()
        if len(seg) > fade: seg[-fade:] *= np.linspace(1, 0, fade)
        if prev > 0 and len(seg) > fade: seg[:fade] *= np.linspace(0, 1, fade)
        pieces += [seg, np.zeros(int(add*SR), np.float32)]
        shifts.append((c/SR, add)); prev = c
    seg = audio[prev:].copy()
    if prev > 0 and len(seg) > fade: seg[:fade] *= np.linspace(0, 1, fade)
    pieces.append(seg)
    out = np.concatenate(pieces)
    def shift(t):
        return t + cfg['lead'] + sum(add for c, add in shifts if t >= c)
    for w in words:
        w['s'] = round(shift(w['s']), 3); w['e'] = round(shift(w['e']), 3)
    # fin réelle de chaque mot plafonnée par le début du suivant
    for a, b in zip(words, words[1:]): a['e'] = min(a['e'], b['s'])
    sentences = []
    for s in sents:
        ws = [words[i] for i in s['idx']]
        real = [w for w in ws if not is_punct(w['t'])]
        sentences.append(dict(text=s['text'], start=real[0]['s'], end=real[-1]['e'], words=[dict(t=w['t'], s=w['s'], e=w['e'], i=i) for i, w in zip(s['idx'], ws)]))
    ecw = words[ref(cfg['endcard'])]
    ec_word = ecw['e'] if cfg.get('endcard_edge') == 'end' else ecw['s']
    endcard = round(ec_word + cfg.get('endcard_off', -0.35), 3)
    last = sentences[-1]['end']
    duration = max(endcard + cfg.get('hold', 3.6), last + 1.4)
    nframes = int(np.ceil(duration*FPS))
    duration = nframes/FPS
    out = np.concatenate([out, np.zeros(max(0, int(duration*SR) - len(out)), np.float32)])[:int(duration*SR)]
    wav = ROOT/f'build/voice/{v}.wav'
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','pcm_s24le',str(wav)], input=out.tobytes(), check=True)
    # repères
    def anchor(spec):
        if 't' in spec: t = spec['t']
        elif spec.get('at') == 'endcard': t = endcard
        else:
            at = spec['at']; m = re.fullmatch(r's(\d+)([.:])(.+)', at); s = sentences[int(m.group(1))]; key = m.group(3)
            if m.group(2) == '.': w = s['words'][int(key)]
            else: w = next(w for w in s['words'] if norm(w['t']).startswith(norm(key)))
            t = w['e'] if spec.get('edge') == 'end' else w['s']
        return round(t + spec.get('off', 0), 3)
    cues_path = ROOT/f'data/cues/{v}.json'
    cues = {}
    if cues_path.exists():
        for cid, spec in json.loads(cues_path.read_text()).items():
            cues[cid] = dict(t=anchor(spec), **{k: spec[k] for k in ('sfx', 'gain') if k in spec})
    tl = dict(id=v, fps=FPS, duration=duration, durationInFrames=nframes, endcard=endcard, sentences=sentences, cues=cues)
    (ROOT/f'data/timeline/{v}.json').write_text(json.dumps(tl, ensure_ascii=False, indent=1))
    print(f"{v}: durée {duration:.2f}s ({nframes} images), voix {last:.2f}s, écran de fin {endcard:.2f}s, {len(cues)} repères")

for v in (sys.argv[1:] or list(scripts)):
    build(v)
