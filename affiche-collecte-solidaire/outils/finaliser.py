"""Finalise les exports de l'affiche (à lancer après outils/exporter.js).

  - PDF : métadonnées (titre, sujet, langue) ; pour la version imprimeur,
    boîtes TrimBox (format fini A4) et BleedBox (fonds perdus 3 mm) ;
  - PNG haute résolution 300 dpi (2480 × 3508 px), rendu à partir du PDF A4 ;
  - aperçu JPEG léger (150 dpi) pour l'envoi par message ou l'ENT.

Usage, depuis le dossier affiche-collecte-solidaire :  python3 outils/finaliser.py
"""

import os
import subprocess
import tempfile

import pikepdf
from PIL import Image

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EXPORTS = os.path.join(RACINE, "exports")
MM = 72 / 25.4

TITRE = "Donnons une seconde vie à nos vêtements — Grande collecte solidaire"
SUJET = ("Affiche A4 de la collecte solidaire de vêtements du collège Louis Pergaud "
         "(Pierrefontaine-les-Varans), en partenariat avec l’association Au Bonheur des Enfants.")
MOTS_CLES = "collecte solidaire, vêtements, collège Louis Pergaud, Au Bonheur des Enfants"


def boites_depuis_le_haut(pdf_page, boites_mm):
    """Chrome place le contenu depuis le haut de la page : on mesure donc les boîtes
    depuis le bord supérieur réel de la MediaBox (exactitude au centième de mm)."""
    hauteur = float(pdf_page.mediabox[3])
    resultat = {}
    for nom, (gauche, haut, droite, bas) in boites_mm.items():
        resultat[nom] = pikepdf.Array([round(gauche * MM, 3), round(hauteur - bas * MM, 3),
                                       round(droite * MM, 3), round(hauteur - haut * MM, 3)])
    return resultat


def metadonnees(chemin, boites_mm=None):
    with pikepdf.open(chemin, allow_overwriting_input=True) as pdf:
        with pdf.open_metadata() as meta:
            meta["dc:title"] = TITRE
            meta["dc:description"] = SUJET
            meta["dc:language"] = ["fr-FR"]
            meta["pdf:Keywords"] = MOTS_CLES
        pdf.docinfo["/Title"] = TITRE
        pdf.docinfo["/Subject"] = SUJET
        pdf.docinfo["/Keywords"] = MOTS_CLES
        pdf.Root.Lang = pikepdf.String("fr-FR")
        if boites_mm:
            for page in pdf.pages:
                for nom, valeur in boites_depuis_le_haut(page, boites_mm).items():
                    page.obj[nom] = valeur
        pdf.save(chemin)


a4 = os.path.join(EXPORTS, "affiche-collecte-solidaire_A4.pdf")
imprimeur = os.path.join(EXPORTS, "affiche-collecte-solidaire_A4_imprimeur_fonds-perdus.pdf")

metadonnees(a4)
# Page imprimeur : 236 × 323 mm ; fonds perdus à 10 mm des bords ; format fini à 13 mm.
# (gauche, haut, droite, bas) en mm depuis le coin supérieur gauche de la page
metadonnees(imprimeur, {
    "/BleedBox": (10, 10, 226, 313),
    "/TrimBox": (13, 13, 223, 310),
    "/ArtBox": (13, 13, 223, 310),
})
print("PDF finalisés (métadonnées, TrimBox/BleedBox).")

# PNG 300 dpi rendu depuis le PDF A4
png = os.path.join(EXPORTS, "affiche-collecte-solidaire_A4_300dpi.png")
with tempfile.TemporaryDirectory() as tmp:
    base = os.path.join(tmp, "rendu")
    subprocess.run(["pdftoppm", "-scale-to-x", "2480", "-scale-to-y", "3508", "-png", "-singlefile", a4, base], check=True)
    image = Image.open(base + ".png").convert("RGB")
image.save(png, dpi=(300, 300), optimize=True)
print("PNG :", os.path.basename(png), image.size)

apercu = os.path.join(EXPORTS, "affiche-collecte-solidaire_apercu.jpg")
image.resize((1240, 1754), Image.LANCZOS).save(apercu, quality=88, dpi=(150, 150), optimize=True, progressive=True)
print("Aperçu :", os.path.basename(apercu))
