#!/usr/bin/env python3
"""Contrôle visuel du calage voix/texte sur les MP4 finaux.

Pour quelques mots par vidéo, extrait l'image du fichier final 3 images après le début réel du mot
(horodatage ElevenLabs) et y mesure la couleur des sous-titres : le mot prononcé doit apparaître en bleu.
Produit build/sync_check.png (bande des sous-titres, mot attendu en légende).
"""
import glob, json, os, subprocess
import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
rows = []
for p in sorted(glob.glob('export/avec_musique/WEBPRO_*.mp4')):
    vid = 'v' + str(int(os.path.basename(p)[7:9]))
    tl = json.load(open(f'data/timeline/{vid}.json'))
    words = [w for s in tl['sentences'] for w in s['words'] if w['s'] < tl['endcard'] - 0.5 and len(w['t']) > 3]
    pick = [words[len(words) * k // 4] for k in (1, 2, 3)]
    for w in pick:
        t = (round(w['s'] * 60) + 3) / 60
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', f'{t:.4f}', '-i', p, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
        im = Image.frombytes('RGB', (1080, 1920), raw).crop((150, 1285, 930, 1505))
        a = np.asarray(im).astype(int)
        blue = ((a[..., 2] > 200) & (a[..., 0] < 60) & (a[..., 1] > 90) & (a[..., 1] < 160)).sum()
        d = ImageDraw.Draw(im)
        d.rectangle((0, 0, 779, 34), fill=(0, 0, 0))
        d.text((8, 8), f"{vid} t={w['s']:.2f}s  attendu : « {w['t']} »  pixels bleus : {blue}", fill=(255, 255, 0))
        rows.append(im)
        print(f"{vid} {w['s']:6.2f}s  {w['t']:20s} bleu={blue}")
sheet = Image.new('RGB', (780, 230 * len(rows)), (40, 40, 40))
for i, im in enumerate(rows):
    sheet.paste(im, (0, i * 230))
sheet.save('build/sync_check.png')
