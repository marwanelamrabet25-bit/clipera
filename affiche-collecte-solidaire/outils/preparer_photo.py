"""Préparation de la photographie principale de l'affiche.

Étapes (retouche photographique classique, comme dans Lightroom/Photoshop) :
  1. uniformisation douce de l'éclairage du mur (correction de vignetage) ;
  2. étalonnage chaud et lumineux, accordé au blanc cassé de la charte (#F7F5F0) ;
  3. extension du mur vers le haut (agrandissement de la zone de fond) avec
     un grain photographique identique, pour accueillir l'en-tête et le titre ;
  4. recadrage bas et export JPEG haute qualité.

Usage : python3 preparer_photo.py <photo_originale.png> <sortie.jpg>
"""

import sys

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

SRC, DST = sys.argv[1], sys.argv[2]

# Paramètres (pixels de la photo originale 2288 x 1824)
EXTENSION_PX = 640        # hauteur de mur ajoutée au-dessus de la photo
CROP_BOTTOM_PX = 1772     # on garde la photo jusqu'à cette ligne (table devant la pile)
TABLE_EDGE_PX = 1318      # bord arrière de la table
WALL_TARGET = np.array([243.0, 240.5, 234.5])   # mur après correction (chaud, lumineux)
PAGE_TOP = np.array([247.0, 245.0, 240.0])      # #F7F5F0 tout en haut de l'affiche
VIGNETTE_STRENGTH = 0.82  # 1 = mur parfaitement uniforme ; < 1 garde un peu de lumière naturelle

img = np.asarray(Image.open(SRC).convert("RGB")).astype(np.float64)
H, W, _ = img.shape
yy, xx = np.mgrid[0:H, 0:W]

# --- 1. Modèle d'éclairage du mur -------------------------------------------
lum = img @ np.array([0.2126, 0.7152, 0.0722])
mx, mn = img.max(2), img.min(2)
sat = (mx - mn) / np.maximum(mx, 1)
wall = (sat < 0.06) & (lum > 185)
wall &= (yy < 440) | ((yy < TABLE_EDGE_PX - 20) & (xx < 1060))
ys, xs = np.nonzero(wall)
step = max(1, len(ys) // 60000)
ys, xs = ys[::step], xs[::step]
u, v = xs / W, ys / H


def basis(u, v):
    return np.stack([np.ones_like(u), u, v, u * u, u * v, v * v,
                     u ** 3, u * u * v, u * v * v, v ** 3], axis=-1)


A = basis(u, v)
fits = []
for c in range(3):
    coef, *_ = np.linalg.lstsq(A, np.log(img[ys, xs, c]), rcond=None)
    fits.append(coef)

U, V = xx / W, np.minimum(yy, TABLE_EDGE_PX) / H   # sous la table : on prolonge la dernière ligne
B = basis(U, V)
wall_model = np.stack([np.exp(B @ fits[c]) for c in range(3)], axis=-1)
wall_model = gaussian_filter(wall_model, sigma=(25, 25, 0))

# gain = ce qu'il faut pour amener le mur à la cible, appliqué partiellement
gain = (WALL_TARGET / wall_model) ** VIGNETTE_STRENGTH
ref_gain = (WALL_TARGET / np.median(wall_model[wall], axis=0)) ** VIGNETTE_STRENGTH
# on complète la correction partielle par un gain global, pour atteindre la cible au centre du mur
gain *= (WALL_TARGET / np.median(wall_model[wall], axis=0)) / ref_gain
out = img * gain

# --- 2. Étalonnage : légère courbe en S, ombres un peu relevées ------------------
x = np.clip(out / 255.0, 0, 1)
x = x + 0.035 * np.sin(np.pi * x) * (x - 0.45) * 2.2  # contraste doux des tons moyens
x = 0.012 + x * 0.988                                  # noirs légèrement relevés (rendu film)
out = np.clip(x, 0, 1) * 255.0

# --- 3. Grain : mesure sur le mur, puis synthèse pour l'extension ------------------
patch = img[60:420, 80:1000]
hp = patch - gaussian_filter(patch, sigma=(2.0, 2.0, 0))
grain_sd = hp.reshape(-1, 3).std(0)
print("grain (écart-type par canal):", grain_sd.round(2))

rng = np.random.default_rng(2026)
ext_h = EXTENSION_PX
blend_h = 260   # zone de fondu entre photo réelle et mur prolongé

# Couleur du mur (basse fréquence) sur les premières lignes de la photo corrigée
top_band = gaussian_filter(out[: blend_h + 40], sigma=(18, 40, 0))
seam_color = top_band[0:40].mean(0)          # couleur par colonne à la jointure (W x 3)
seam_color = gaussian_filter(seam_color, sigma=(60, 0))

# Dégradé vertical : de PAGE_TOP (haut de l'affiche) vers la couleur de jointure
t = np.linspace(0, 1, ext_h)[:, None, None]
t = t * t * (3 - 2 * t)                       # transition douce (smoothstep)
ext = PAGE_TOP[None, None, :] * (1 - t) + seam_color[None, :, :] * t

# grain : bruit de luminance + très léger bruit de chrominance, adouci comme un vrai grain
noise_l = gaussian_filter(rng.normal(0, 1, (ext_h + blend_h, W)), 0.55)
noise_l *= grain_sd.mean() / noise_l.std()
noise_c = gaussian_filter(rng.normal(0, 1, (ext_h + blend_h, W, 3)), (0.7, 0.7, 0))
noise_c *= 0.25 * grain_sd.mean() / noise_c.std()
noise = noise_l[..., None] + noise_c

ext = ext + noise[:ext_h]

# Fondu dans les premières lignes de la photo : on remplace progressivement
# la basse fréquence de la photo par celle du mur prolongé (le grain réel reste).
photo = out.copy()
lowpass = gaussian_filter(photo[:blend_h], sigma=(18, 40, 0))
detail = photo[:blend_h] - lowpass
w = np.linspace(1, 0, blend_h)[:, None, None]
w = w * w * (3 - 2 * w)
photo[:blend_h] = (seam_color[None] * w + lowpass * (1 - w)) + detail

full = np.concatenate([ext, photo[:CROP_BOTTOM_PX]], axis=0)
full = np.clip(full, 0, 255).round().astype(np.uint8)

Image.fromarray(full).save(DST, quality=95, subsampling=0, optimize=True, dpi=(269, 269))
print("sortie:", DST, full.shape[1], "x", full.shape[0], "px")
