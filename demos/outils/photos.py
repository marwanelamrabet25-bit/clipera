"""Prépare les photographies d'une démonstration à partir de son fichier sources.json.

    python3 demos/outils/photos.py demos/restaurant [nom ...]

Chaque entrée de sources.json indique l'identifiant Pexels, le cadrage (fractions de l'image
d'origine : gauche, haut, droite, bas) et, si besoin, un traitement. Le script télécharge
l'original, recadre, redimensionne et enregistre src/photos/<nom>.jpg. Les formats AVIF et WebP
sont ensuite produits par Astro au moment du build. Nécessite Pillow (pip install pillow).
"""
import json, os, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageEnhance, ImageOps

racine = sys.argv[1].rstrip("/")
voulus = set(sys.argv[2:])
dossier = os.path.join(racine, "src/photos")
cache = os.environ.get("PHOTOS_CACHE", os.path.join(tempfile.gettempdir(), "photos-pexels"))
os.makedirs(cache, exist_ok=True)
entrees = json.load(open(os.path.join(dossier, "sources.json"), encoding="utf-8"))


def prepare(e):
    if voulus and e["nom"] not in voulus:
        return None
    ident = e["pexels"]
    brut = os.path.join(cache, f"{ident}.jpg")
    if not os.path.exists(brut):
        url = f"https://images.pexels.com/photos/{ident}/pexels-photo-{ident}.jpeg?auto=compress&cs=tinysrgb&fit=max&w=2400&h=2800"
        subprocess.run(["curl", "-sf", "-m", "60", "-o", brut, url], check=True)
    im = ImageOps.exif_transpose(Image.open(brut)).convert("RGB")
    if e.get("cadre"):
        g, h, d, b = e["cadre"]
        im = im.crop((round(g * im.width), round(h * im.height), round(d * im.width), round(b * im.height)))
    im.thumbnail((e.get("max", 2000), e.get("max", 2000)), Image.LANCZOS)
    # "effacer" : petites marques visibles, remplacées par la matière qui les entoure (fractions g, h, d, b).
    for g, h, d, b in e.get("effacer", []):
        g, h, d, b = round(g * im.width), round(h * im.height), round(d * im.width), round(b * im.height)
        avant, apres = im.crop((g - 3, h, g - 2, b)), im.crop((d + 2, h, d + 3, b))
        for x in range(g, d):
            im.paste(Image.blend(avant, apres, (x - g) / (d - g)), (x, h))
    for reglage, valeur in e.get("traitement", {}).items():
        if reglage == "noir-et-blanc":
            im = ImageOps.autocontrast(ImageOps.grayscale(im), cutoff=tuple(valeur)).convert("RGB")
        elif reglage == "teinte":  # noir et blanc teinté : ombres, demi-teintes, lumières
            im = ImageOps.colorize(ImageOps.grayscale(im), black=valeur[0], mid=valeur[1], white=valeur[2])
        elif reglage == "saturation":
            im = ImageEnhance.Color(im).enhance(valeur)
        elif reglage == "contraste":
            im = ImageEnhance.Contrast(im).enhance(valeur)
        elif reglage == "lumiere":
            im = ImageEnhance.Brightness(im).enhance(valeur)
        elif reglage == "blancs":  # corrige une dominante : facteurs rouge, vert, bleu
            im = Image.merge("RGB", [c.point(lambda v, f=f: min(255, round(v * f))) for c, f in zip(im.split(), valeur)])
    sortie = os.path.join(dossier, e["nom"] + ".jpg")
    im.save(sortie, quality=84, optimize=True, progressive=True)
    return f"{e['nom']:<22}{im.width}×{im.height}  {os.path.getsize(sortie) // 1024} Ko"


with ThreadPoolExecutor(4) as pool:
    for ligne in pool.map(prepare, entrees):
        if ligne:
            print(ligne)
