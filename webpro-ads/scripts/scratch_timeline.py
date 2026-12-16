#!/usr/bin/env python3
"""Timeline PROVISOIRE d'une vidéo dont la voix n'est pas encore générée.

Les mots reçoivent des durées estimées au débit réel de Hugo (mesuré sur la prise x3 : environ 17 caractères/s),
puis les respirations de data/pacing.json et les repères de data/cues/<id>.json sont appliqués comme dans
build_timeline.py. Sert seulement à construire et vérifier les animations : rien n'est écrit dans cache/tts/,
aucune voix n'est créée, et la timeline porte "provisional": true. build_timeline.py la remplace dès que la vraie
prise est en cache. Usage : python3 scripts/scratch_timeline.py x1 [x2 …]"""
import json, re, sys, unicodedata
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
FPS = 60
CPS = 18.0  # caractères par seconde, espaces compris (calé sur la prise x3)
scripts = json.loads((ROOT / 'data/scripts.json').read_text())
pacing = json.loads((ROOT / 'data/pacing.json').read_text())

def norm(s): return unicodedata.normalize('NFD', s.lower()).encode('ascii', 'ignore').decode()
def is_punct(t): return re.fullmatch(r'[\W_]+', t) is not None

def build(v):
    if (ROOT / f'cache/tts/{v}.json').exists():
        sys.exit(f'{v} : la vraie prise est en cache, utiliser build_timeline.py')
    cfg = pacing[v]
    words, sents = [], []
    for si, text in enumerate(scripts[v]):
        idx = []
        for tok in text.split(' '):
            idx.append(len(words)); words.append(dict(t=tok, i=len(words)))
        sents.append(dict(text=text, idx=idx))
    pause_after = {}
    for a, add in cfg['pauses']:
        m = re.fullmatch(r's(\d+)\.(-?\d+)', a); s = sents[int(m.group(1))]
        pause_after[s['idx'][int(m.group(2))]] = add
    t = cfg['lead']
    for w in words:
        tok = w['t']
        if is_punct(tok):  # « : » « ? » isolés
            w['s'] = w['e'] = round(t, 3); t += 0.08
        else:
            d = (len(tok) + 1) / CPS
            w['s'] = round(t, 3); w['e'] = round(t + d * 0.92, 3); t += d
            if tok[-1] in ',;:': t += 0.06
            if tok[-1] in '.?!…': t += 0.08
        t += pause_after.get(w['i'], 0)
    sentences = []
    for s in sents:
        ws = [words[i] for i in s['idx']]
        real = [w for w in ws if not is_punct(w['t'])]
        sentences.append(dict(text=s['text'], start=real[0]['s'], end=real[-1]['e'], words=[dict(t=w['t'], s=w['s'], e=w['e'], i=w['i']) for w in ws]))
    m = re.fullmatch(r's(\d+)([.:])(.+)', cfg['endcard']); s = sentences[int(m.group(1))]
    ecw = s['words'][int(m.group(3))] if m.group(2) == '.' else next(w for w in s['words'] if norm(w['t']).startswith(norm(m.group(3))))
    endcard = round(ecw['s'] + cfg.get('endcard_off', -0.35), 3)
    last = sentences[-1]['end']
    import math
    duration = max(endcard + cfg.get('hold', 3.6), last + 1.4)
    nframes = int(math.ceil(duration * FPS)); duration = nframes / FPS
    def anchor(spec):
        if 't' in spec: tt = spec['t']
        elif spec.get('at') == 'endcard': tt = endcard
        else:
            mm = re.fullmatch(r's(\d+)([.:])(.+)', spec['at']); ss = sentences[int(mm.group(1))]; key = mm.group(3)
            w = ss['words'][int(key)] if mm.group(2) == '.' else next(w for w in ss['words'] if norm(w['t']).startswith(norm(key)))
            tt = w['e'] if spec.get('edge') == 'end' else w['s']
        return round(tt + spec.get('off', 0), 3)
    cues = {}
    cp = ROOT / f'data/cues/{v}.json'
    if cp.exists():
        for cid, spec in json.loads(cp.read_text()).items():
            cues[cid] = dict(t=anchor(spec), **{k: spec[k] for k in ('sfx', 'gain') if k in spec})
    tl = dict(id=v, provisional=True, fps=FPS, duration=duration, durationInFrames=nframes, endcard=endcard, sentences=sentences, cues=cues)
    (ROOT / f'data/timeline/{v}.json').write_text(json.dumps(tl, ensure_ascii=False, indent=1))
    print(f'{v} (PROVISOIRE) : durée {duration:.2f}s ({nframes} images), voix {last:.2f}s, écran de fin {endcard:.2f}s, {len(cues)} repères')

for v in sys.argv[1:]:
    build(v)
