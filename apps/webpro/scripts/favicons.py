#!/usr/bin/env python3
"""
Génère les icônes du site (onglet du navigateur, résultats Google, écran d'accueil) à partir de l'icône officielle
public/brand/icon-512.png, sans modifier le « W » du logo.

Principe :
  1. le « W » est détouré de l'icône officielle (fond sombre retiré proprement, pixel par pixel) ;
  2. il est replacé sur la même tuile sombre arrondie, avec le même liseré bleu électrique, mais dessinée nette à
     chaque taille (au lieu de réduire une seule image de 512 px, qui devient floue en 16 ou 32 px) ;
  3. chaque taille a sa propre marge : le « W » est plus grand dans les très petites icônes pour rester lisible.

Fichiers écrits :
  src/app/favicon.ico        16, 32 et 48 px (onglets, favoris, Google)
  src/app/icon.png           192 px (multiple de 48 px, comme le recommande Google pour les favicons)
  src/app/apple-icon.png     180 px, carré plein (iOS arrondit lui-même les coins)
  public/icons/icon-192.png, icon-512.png, icon-maskable-512.png   (manifeste : Android, raccourcis)

Usage : python3 scripts/favicons.py   (depuis apps/webpro)
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "public/brand/icon-512.png"

# Mesures relevées sur l'icône officielle (512 px).
W_BOX = (67, 151, 452, 360)  # cadre du « W » ; s'arrête au-dessus de marques parasites présentes sous le logo (y ≥ 362)
BG_PROBE_X = 50  # colonne de fond pur (entre le liseré et le W) : dégradé vertical du fond
TILE_TOP = (15, 21, 31)  # couleurs de la tuile officielle, haut → bas
TILE_BOTTOM = (6, 8, 11)
OUTLINE = (8, 123, 255)  # bleu électrique de la charte (--color-electric)
RADIUS = 0.21  # rayon des coins de la tuile officielle (≈ 108 px sur 512)
SS = 4  # suréchantillonnage pour des bords parfaitement lisses


def extract_w() -> Image.Image:
    """Détoure le W : pour chaque pixel, retire le fond connu (dégradé vertical) et en déduit l'opacité."""
    src = np.asarray(Image.open(SOURCE).convert("RGB"), dtype=np.float64)
    x0, y0, x1, y1 = W_BOX
    crop = src[y0:y1, x0:x1]
    bg = src[y0:y1, BG_PROBE_X][:, None, :]  # fond de chaque ligne
    alpha = np.clip(((crop - bg) / np.maximum(255.0 - bg, 1.0)).max(axis=2), 0.0, 1.0)
    alpha[alpha < 0.03] = 0.0  # bruit de compression du fond
    safe = np.maximum(alpha, 1e-6)[..., None]
    color = np.clip(bg + (crop - bg) / safe, 0, 255)
    rgba = np.dstack([color, alpha * 255.0]).round().astype(np.uint8)
    img = Image.fromarray(rgba, "RGBA")
    return img.crop(img.getbbox())  # cadre serré sur le dessin


def vertical_gradient(size: int, top, bottom) -> Image.Image:
    t = np.linspace(0.0, 1.0, size)[:, None, None]
    rows = (np.array(top) * (1 - t) + np.array(bottom) * t).round().astype(np.uint8)
    return Image.fromarray(np.repeat(rows, size, axis=1), "RGB").convert("RGBA")


def render(w_layer: Image.Image, size: int, pad: float, rounded: bool = True, outline: bool = True) -> Image.Image:
    n = size * SS
    tile = vertical_gradient(n, TILE_TOP, TILE_BOTTOM)
    radius = round(RADIUS * n) if rounded else 0

    if outline:
        # Liseré : ~1,3 % de la taille comme sur l'icône officielle, jamais moins d'un pixel final.
        stroke = max(SS, round(0.013 * n))
        # PIL trace le contour vers l'intérieur du cadre : collé au bord, sans bande sombre à l'extérieur.
        ImageDraw.Draw(tile).rounded_rectangle((0, 0, n - 1, n - 1), radius=radius, outline=OUTLINE + (255,), width=stroke)

    # Le W, centré sur son cadre, à la largeur voulue.
    target_w = round(n * (1 - 2 * pad))
    target_h = round(w_layer.height * target_w / w_layer.width)
    w = w_layer.convert("RGBa").resize((target_w, target_h), Image.LANCZOS).convert("RGBA")
    tile.alpha_composite(w, ((n - target_w) // 2, (n - target_h) // 2))

    if rounded:
        mask = Image.new("L", (n, n), 0)
        ImageDraw.Draw(mask).rounded_rectangle((0, 0, n - 1, n - 1), radius=radius, fill=255)
        tile.putalpha(mask)

    out = tile.convert("RGBa").resize((size, size), Image.LANCZOS).convert("RGBA")
    if size <= 48:  # un peu de netteté pour les tout petits formats
        out = out.filter(ImageFilter.UnsharpMask(radius=0.6, percent=70, threshold=0))
    return out


def main() -> None:
    w = extract_w()
    app = ROOT / "src/app"
    icons = ROOT / "public/icons"
    icons.mkdir(parents=True, exist_ok=True)

    # Petits formats sans liseré : à 16-48 px il alourdit l'icône et vole de la place au W.
    ico = [render(w, s, pad=p, outline=False) for s, p in ((16, 0.06), (32, 0.09), (48, 0.10))]
    ico[2].save(app / "favicon.ico", format="ICO", sizes=[(16, 16), (32, 32), (48, 48)], append_images=ico[:2])

    render(w, 192, pad=0.12).save(app / "icon.png", optimize=True)
    render(w, 180, pad=0.16, rounded=False, outline=False).convert("RGB").save(app / "apple-icon.png", optimize=True)

    render(w, 192, pad=0.12).save(icons / "icon-192.png", optimize=True)
    render(w, 512, pad=0.12).save(icons / "icon-512.png", optimize=True)
    # Maskable : carré plein, W dans la zone de sécurité centrale (80 %) que les lanceurs Android ne rognent pas.
    render(w, 512, pad=0.22, rounded=False, outline=False).convert("RGB").save(icons / "icon-maskable-512.png", optimize=True)

    print("Icônes générées :", ", ".join(str(p.relative_to(ROOT)) for p in [
        app / "favicon.ico", app / "icon.png", app / "apple-icon.png",
        icons / "icon-192.png", icons / "icon-512.png", icons / "icon-maskable-512.png",
    ]))


if __name__ == "__main__":
    main()
