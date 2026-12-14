"""Construit les polices statiques de l'affiche à partir des polices variables
Fraunces et DM Sans (licence SIL Open Font License 1.1, sans nom réservé).

Pourquoi des polices statiques : les PDF produits par Chrome incorporent alors de
vraies polices TrueType (texte sélectionnable et modifiable), au lieu de
contours de glyphes.

On ajoute aussi l'espace fine insécable (U+202F), absente des fichiers sources,
indispensable à la typographie française (avant ? ! ; et dans les « »).

Usage : python3 construire_polices.py <dossier_fraunces_variable> <dossier_dmsans_variable> <dossier_sortie>
(les dossiers sont ceux des paquets npm @fontsource-variable/fraunces et @fontsource-variable/dm-sans)
"""

import os
import sys

from fontTools.ttLib import TTFont
from fontTools.ttLib.tables._g_l_y_f import Glyph
from fontTools.varLib.instancer import instantiateVariableFont

FRAUNCES, DMSANS, OUT = sys.argv[1:4]
os.makedirs(OUT, exist_ok=True)

# (fichier source, axes, famille, style, nom PostScript, graisse OS/2, italique, gras RIBBI, famille typographique, style typographique)
INSTANCES = [
    ("fraunces-latin-full-normal.woff2", {"opsz": 144, "wght": 540, "SOFT": 30, "WONK": 0},
     "Fraunces Display", "Regular", "FrauncesDisplay-Regular", 500, False, False, None, None),
    ("fraunces-latin-full-italic.woff2", {"opsz": 144, "wght": 480, "SOFT": 60, "WONK": 0},
     "Fraunces Display", "Italic", "FrauncesDisplay-Italic", 500, True, False, None, None),
    ("fraunces-latin-full-normal.woff2", {"opsz": 28, "wght": 460, "SOFT": 50, "WONK": 0},
     "Fraunces Text", "Regular", "FrauncesText-Regular", 400, False, False, None, None),
    ("fraunces-latin-full-italic.woff2", {"opsz": 28, "wght": 430, "SOFT": 60, "WONK": 0},
     "Fraunces Text", "Italic", "FrauncesText-Italic", 400, True, False, None, None),
    ("dm-sans-latin-opsz-normal.woff2", {"opsz": 10, "wght": 400},
     "DM Sans", "Regular", "DMSans-Regular", 400, False, False, None, None),
    ("dm-sans-latin-opsz-normal.woff2", {"opsz": 10, "wght": 600},
     "DM Sans SemiBold", "Regular", "DMSans-SemiBold", 600, False, False, "DM Sans", "SemiBold"),
    ("dm-sans-latin-opsz-normal.woff2", {"opsz": 10, "wght": 700},
     "DM Sans", "Bold", "DMSans-Bold", 700, False, True, None, None),
]

NARROW_NBSP = 0x202F
FINE_SPACE_EM = 0.16


def add_narrow_nbsp(font):
    cmap = font.getBestCmap()
    if NARROW_NBSP in cmap:
        return
    upm = font["head"].unitsPerEm
    name = "uni202F"
    order = font.getGlyphOrder() + [name]
    font.setGlyphOrder(order)
    glyph = Glyph()
    glyph.numberOfContours = 0
    font["glyf"].glyphs[name] = glyph
    if hasattr(font["glyf"], "glyphOrder"):
        font["glyf"].glyphOrder = order
    font["hmtx"].metrics[name] = (round(FINE_SPACE_EM * upm), 0)
    font["maxp"].numGlyphs = len(order)
    for table in font["cmap"].tables:
        if table.isUnicode():
            table.cmap[NARROW_NBSP] = name


def set_names(font, family, style, ps, typo_family, typo_style):
    name = font["name"]
    full = f"{family} {style}" if style != "Regular" else family
    if typo_family:
        full = f"{typo_family} {typo_style}"
    for rec in list(name.names):
        if rec.nameID in (1, 2, 3, 4, 6, 16, 17, 21, 22, 25):
            name.removeNames(nameID=rec.nameID)
    entries = {1: family, 2: style, 3: f"{ps};affiche-collecte-solidaire", 4: full, 6: ps}
    if typo_family:
        entries[16] = typo_family
        entries[17] = typo_style
    for nid, val in entries.items():
        name.setName(val, nid, 3, 1, 0x409)
        name.setName(val, nid, 1, 0, 0)


for src, axes, family, style, ps, weight, italic, bold, tfam, tsty in INSTANCES:
    base = FRAUNCES if src.startswith("fraunces") else DMSANS
    font = TTFont(os.path.join(base, src))
    font = instantiateVariableFont(font, axes, inplace=False, updateFontNames=False)
    font.flavor = None
    add_narrow_nbsp(font)
    set_names(font, family, style, ps, tfam, tsty)
    os2 = font["OS/2"]
    os2.usWeightClass = weight
    fs = os2.fsSelection & ~0b1100001  # efface ITALIC, BOLD, REGULAR
    if italic:
        fs |= 0b1
    if bold:
        fs |= 0b100000
    if not italic and not bold:
        fs |= 0b1000000
    os2.fsSelection = fs
    font["head"].macStyle = (0b10 if italic else 0) | (0b1 if bold else 0)
    font["post"].italicAngle = font["post"].italicAngle if italic else 0
    for t in ("STAT", "MVAR", "HVAR", "avar", "fvar", "gvar", "cvar"):
        if t in font:
            del font[t]
    path = os.path.join(OUT, f"{ps}.ttf")
    font.save(path)
    print(f"{path}  ({', '.join(f'{k}={v}' for k, v in axes.items())})")
