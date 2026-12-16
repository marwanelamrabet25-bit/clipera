#!/usr/bin/env python3
"""Contrôle des livrables : format vidéo, durée, loudness après encodage AAC, calage audio/image.

Usage : python3 scripts/verify.py   (lit export/avec_musique et export/sans_musique)
"""
import glob, json, os, re, subprocess
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
VID = {'01': 'v1', '02': 'v2', '03': 'v3', '04': 'v4', '05': 'v5'}


def probe(p):
    j = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', p], capture_output=True, text=True).stdout)
    v = next(s for s in j['streams'] if s['codec_type'] == 'video')
    a = next(s for s in j['streams'] if s['codec_type'] == 'audio')
    return v, a, j['format']


def ebur(p):
    out = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', p, '-map', '0:a', '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    tail = out[out.rfind('Summary:'):]
    I = float(re.search(r'I:\s+(-?[\d.]+) LUFS', tail).group(1))
    tp = float(re.search(r'Peak:\s+(-?[\d.]+) dBFS', tail).group(1))
    return I, tp


def pcm(p, sr=8000):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-map', '0:a', '-ac', '1', '-ar', str(sr), '-f', 'f32le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.float32)


def lag_ms(a, b, sr=8000, maxlag=0.2):
    """Décalage (ms) de a par rapport à b, par intercorrélation sur ±200 ms."""
    n = min(len(a), len(b)); a, b = a[:n], b[:n]
    m = int(maxlag * sr)
    best = max(range(-m, m + 1), key=lambda k: np.dot(a[max(0, k):n + min(0, k)], b[max(0, -k):n - max(0, k)]))
    return 1000 * best / sr


ok = True
for p in sorted(glob.glob('export/*/WEBPRO_*.mp4') + glob.glob('export/serie2/*/WEBPRO_*.mp4') + glob.glob('export/serie3/*/WEBPRO_*.mp4')):
    m = re.match(r'WEBPRO_(S[23]_)?(\d\d)_', os.path.basename(p))
    vid = ('w' + m.group(2)) if m.group(1) == 'S2_' else ('x' + str(int(m.group(2)))) if m.group(1) == 'S3_' else VID[m.group(2)]
    tl = json.load(open(f'data/timeline/{vid}.json'))
    v, a, f = probe(p)
    fps = eval(v['r_frame_rate'])
    dur = float(f['duration']); want = tl['durationInFrames'] / tl['fps']
    I, tp = ebur(p)
    ref = 'build/audio/' + vid + ('_nomusic' if 'sans-musique' in p else '_mix') + '.wav'
    lag = lag_ms(pcm(p), pcm(ref))
    checks = {
        'h264': v['codec_name'] == 'h264', '1080x1920': (v['width'], v['height']) == (1080, 1920), '60fps': abs(fps - 60) < 0.01,
        'yuv420p': v['pix_fmt'] == 'yuv420p', 'bt709': v.get('color_space') == 'bt709' and v.get('color_range') == 'tv', 'aac48k': a['codec_name'] == 'aac' and a['sample_rate'] == '48000',
        'duree': abs(dur - want) < 0.05, 'lufs': abs(I + 14) <= 0.5, 'tp': tp <= -1.0, 'cale': abs(lag) <= 1000 / 60,
    }
    ok &= all(checks.values())
    bad = [k for k, x in checks.items() if not x]
    print(f"{os.path.basename(p):52s} {dur:6.2f}s (attendu {want:.2f}) {int(f['bit_rate'])/1e6:5.1f} Mb/s  {I:+.1f} LUFS  {tp:+.1f} dBTP  décalage {lag:+.1f} ms  {'OK' if not bad else 'ÉCHEC ' + ','.join(bad)}")
print('TOUT EST CONFORME' if ok else 'DES CONTRÔLES ONT ÉCHOUÉ')
