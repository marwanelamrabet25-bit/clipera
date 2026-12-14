"""Fabrique les fichiers définitifs de l'affiche (à lancer après outils/exporter.js).

À partir de la planche exportée par Chrome (format A4 + 3 mm de marge technique tout autour),
on produit des fichiers aux dimensions exactes, sans marge ni trait de coupe :
  - PDF A4 (210 × 297 mm) ;
  - PDF A3 (297 × 420 mm) : agrandissement exact de l'A4 (× 297/210). Les formats A ont tous
    le même rapport √2 : rien n'est recadré ni déformé, et les textes restent vectoriels ;
  - PNG 300 dpi de chaque format (A4 : 2480 × 3508 px ; A3 : 3508 × 4961 px) ;
  - aperçu JPEG léger (150 dpi) pour l'envoi par message ou l'ENT.
La marge technique de la planche garantit seulement un bord net : elle est rognée.

Usage, depuis le dossier affiche-collecte-solidaire :  python3 outils/finaliser.py
"""

import os
import subprocess
import sys
import tempfile

import pikepdf
from PIL import Image

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EXPORTS = os.path.join(RACINE, "exports")
PLANCHE = os.path.join(EXPORTS, "_planche.pdf")
MM = 72 / 25.4
MARGE = 3           # mm de marge technique autour du format, dans la planche
A4 = (210, 297)     # format de composition, en mm

# nom, format en mm, taille du PNG à 300 dpi
FORMATS = [
    ("A4", (210, 297), (2480, 3508)),
    ("A3", (297, 420), (3508, 4961)),
]

TITRE = "Donnons une seconde vie à nos vêtements — Grande collecte solidaire"
MOTS_CLES = "collecte solidaire, vêtements, collège Louis Pergaud, Au Bonheur des Enfants"


def sujet(nom):
    return (f"Affiche {nom} de la collecte solidaire de vêtements du collège Louis Pergaud "
            "(Pierrefontaine-les-Varans), en partenariat avec l’association Au Bonheur des Enfants.")


def fabriquer_pdf(nom, format_mm, chemin):
    largeur, hauteur = format_mm
    echelle = largeur / A4[0]  # A4 : 1 ; A3 : 297/210
    with pikepdf.open(PLANCHE) as planche, pikepdf.new() as pdf:
        source = planche.pages[0]
        gauche, bas, droite, haut = (float(v) for v in source.mediabox)
        # Coin inférieur gauche du format A4 dans la planche. Chrome place le contenu
        # depuis le haut de la page : on mesure donc depuis le bord supérieur.
        x0 = gauche + MARGE * MM
        y0 = haut - (MARGE + A4[1]) * MM
        # A3 : 297 × 297/210 = 420,04 mm pour 420 mm de haut ; on centre (0,02 mm rognés en haut et en bas).
        decalage = (hauteur * MM - A4[1] * MM * echelle) / 2
        tx, ty = -echelle * x0, decalage - echelle * y0

        forme = pdf.copy_foreign(source.as_form_xobject())
        page = pikepdf.Dictionary(
            Type=pikepdf.Name.Page,
            MediaBox=pikepdf.Array([0, 0, round(largeur * MM, 4), round(hauteur * MM, 4)]),
            Resources=pikepdf.Dictionary(XObject=pikepdf.Dictionary(Planche=forme)),
            Contents=pdf.make_stream(
                f"q {echelle:.7f} 0 0 {echelle:.7f} {tx:.4f} {ty:.4f} cm /Planche Do Q".encode("ascii")),
        )
        if "/Group" in source.obj:  # espace de fusion des transparences, comme la page d'origine
            page.Group = pdf.copy_foreign(source.obj.Group)
        pdf.pages.append(pikepdf.Page(page))

        with pdf.open_metadata() as meta:
            meta["dc:title"] = TITRE
            meta["dc:description"] = sujet(nom)
            meta["dc:language"] = ["fr-FR"]
            meta["pdf:Keywords"] = MOTS_CLES
        pdf.docinfo["/Title"] = TITRE
        pdf.docinfo["/Subject"] = sujet(nom)
        pdf.docinfo["/Keywords"] = MOTS_CLES
        pdf.Root.Lang = pikepdf.String("fr-FR")
        pdf.Root.ViewerPreferences = pikepdf.Dictionary(DisplayDocTitle=True)
        pdf.save(chemin)


def fabriquer_png(pdf, taille, chemin):
    with tempfile.TemporaryDirectory() as tmp:
        base = os.path.join(tmp, "rendu")
        subprocess.run(["pdftoppm", "-scale-to-x", str(taille[0]), "-scale-to-y", str(taille[1]),
                        "-png", "-singlefile", pdf, base], check=True)
        image = Image.open(base + ".png").convert("RGB")
    image.save(chemin, dpi=(300, 300), optimize=True)
    return image


if not os.path.exists(PLANCHE):
    sys.exit("Planche introuvable : lancez d'abord  node outils/exporter.js")

for nom, format_mm, taille in FORMATS:
    pdf = os.path.join(EXPORTS, f"affiche-collecte-solidaire_{nom}.pdf")
    png = os.path.join(EXPORTS, f"affiche-collecte-solidaire_{nom}.png")
    fabriquer_pdf(nom, format_mm, pdf)
    image = fabriquer_png(pdf, taille, png)
    print(f"{nom} : {os.path.basename(pdf)} ({format_mm[0]} × {format_mm[1]} mm) · "
          f"{os.path.basename(png)} {image.size[0]} × {image.size[1]} px")
    if nom == "A4":
        apercu = os.path.join(EXPORTS, "affiche-collecte-solidaire_apercu.jpg")
        image.resize((1240, 1754), Image.LANCZOS).save(apercu, quality=88, dpi=(150, 150),
                                                       optimize=True, progressive=True)
        print("Aperçu :", os.path.basename(apercu))

os.remove(PLANCHE)
