"""Compose la photographie d'ouverture : une vasque devant un mur bleu.

    python3 outils/ouverture.py chemin/vers/33528567.jpg

La photographie d'origine (Pexels 33528567) est cadrée serré. Pour laisser la place au titre, le mur
est prolongé à gauche et en haut, à partir de ses propres couleurs. L'enceinte connectée visible à
gauche, dont la marque est reconnaissable, disparaît sous ce prolongement. Nécessite Pillow et numpy.
"""
import sys
import numpy as np
from PIL import Image, ImageFilter

L, H = 3600, 2640          # toile finale
l = 1840                   # largeur de la photographie dans la toile
o = Image.open(sys.argv[1]).convert("RGB")
o = o.resize((l, round(o.height * l / o.width)), Image.LANCZOS)
a = np.asarray(o).astype(np.float32)
h = a.shape[0]
X0, Y0 = L - l, H - h

# Modèle du mur : la couleur du haut de la photographie, colonne par colonne, prolongée vers le haut,
# et celle du mur nu à gauche de la vasque, ligne par ligne, prolongée vers la gauche.
yy, xx = np.mgrid[0:h, 0:l]
u, v = xx / l, yy / h
ux = np.arange(l) / l
libre = (ux > 0.20) & ((ux < 0.64) | (ux > 0.82)) & (ux < 0.985)
haut = a[2:int(0.03 * h)].mean(0)
T = np.stack([np.polyval(np.polyfit(ux[libre], haut[libre, c], 3), ux) for c in range(3)], -1)
vy = np.arange(h) / h
nu = vy < 0.46
colonne = a[:, int(0.21 * l):int(0.27 * l)].mean(1)
C = np.stack([np.polyval(np.polyfit(vy[nu], colonne[nu, c], 1), np.minimum(vy, 0.5)) for c in range(3)], -1)
C -= C[0]
X = np.clip(np.arange(L) - X0, int(0.21 * l), l - 1)
Y = np.clip(np.arange(H) - Y0, 0, h - 1)
fond = T[X][None, :, :] + C[Y][:, None, :]
# Lumière plus douce vers la gauche, puis le grain de la photographie.
YY, XX = np.mgrid[0:H, 0:L]
fond = fond + (np.clip((X0 + 0.24 * l - XX) / L, 0, 1) ** 1.2 * 46)[..., None]
grain = np.random.default_rng(7).normal(0, 1.5, (H, L, 1))
fond = fond + grain

# Masque de la photographie : fondu en haut et à gauche, en contournant l'enceinte.
def rampe(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)
# Bord de la vasque : première colonne claire en partant de l'intérieur, lissée.
clair = a.mean(-1)
brut = np.full(h, 0.2)
for j in range(int(0.56 * h), int(0.86 * h)):
    ligne = clair[j, : int(0.30 * l)]
    sombres = np.flatnonzero(ligne < 118)
    brut[j] = (sombres.max() + 5) / l if sombres.size else 0.166
j0, j1 = int(0.56 * h), int(0.86 * h)
xs = np.arange(j0, j1)
lisse = np.polyval(np.polyfit(xs[int(0.12 * len(xs)):], brut[j0:j1][int(0.12 * len(xs)):], 5), np.arange(h))
bord = np.interp(vy, [0, 0.44, 0.482, 0.521, 0.56, 0.60], [0.2, 0.2, 0.236, 0.213, 0.187, 0.171])
bord[int(0.60 * h):] = np.maximum(lisse[int(0.60 * h):], 0.166)
bord[j1:] = np.linspace(bord[j1 - 1], 0.36, h - j1)
bord = np.convolve(np.pad(bord, 12, mode="edge"), np.ones(25) / 25, "valid")[:, None]
larg = np.interp(v[:, 0], [0, 0.42, 0.482, 0.521, 0.56, 1], [0.2, 0.12, 0.04, 0.012, 0.007, 0.007])[:, None]
fondu = np.where((u > 0.66) & (u < 0.82), 0.008, 0.10)      # le robinet touche presque le haut : fondu court
m = rampe(u, bord, bord + larg) * rampe(v, 0.0, fondu)
m = m[..., None]
fond[Y0:, X0:] = fond[Y0:, X0:] * (1 - m) + a * m
im = np.clip(fond * 1.2 + 4, 0, 255)
Image.fromarray(im.astype(np.uint8)).resize((3000, 2200), Image.LANCZOS).save("src/photos/ouverture.jpg", quality=88, optimize=True, progressive=True)
