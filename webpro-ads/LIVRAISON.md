# WebPro Agency — 5 publicités verticales : livraison

Tout est dans `export/` (régénérable avec `scripts/render.sh`).

| Dossier | Contenu |
|---|---|
| `avec_musique/` | les 5 vidéos finales : MP4 H.264, 1080×1920, 60 i/s, ~25 Mb/s, BT.709 ; audio AAC 320 kb/s, 48 kHz, −14 LUFS, ≤ −1 dBTP |
| `sans_musique/` | les mêmes vidéos, voix + bruitages seulement (même norme sonore) |
| `stems/<vidéo>/` | `voix.wav`, `bruitages.wav`, `musique.wav` (WAV 24 bits, 48 kHz, au même gain que le mixage final) |
| `couvertures/` | une couverture par vidéo, PNG et JPEG 1080×1920 |

| # | Fichier | Durée | Musique (Mixkit) |
|---|---|---|---|
| 1 | `WEBPRO_01_savoir-faire` | 26,3 s | Possible Dreams — Eugenio Mininni |
| 2 | `WEBPRO_02_vos-clients-vous-cherchent` | 20,7 s | Close Up — Michael Ramir C. |
| 3 | `WEBPRO_03_un-site-a-votre-image` | 23,2 s | House 02 — Lily J |
| 4 | `WEBPRO_04_21-heures` | 27,7 s | Piano Reflections — Ahjay Stelino → Pop Track 03 — Lily J |
| 5 | `WEBPRO_05_une-agence-d-ici` | 29,8 s | The Journey — Ahjay Stelino |

## Contrôles effectués (`scripts/verify.py`, `scripts/sync_check.py`)
- format, cadence, espace colorimétrique, durée exacte au millième près ;
- loudness mesurée sur les fichiers encodés (ebur128) : −14 LUFS intégré, crête vraie ≤ −1 dBTP ;
- décalage audio/image : 0 ms (intercorrélation avec le mixage source) ;
- calage voix/texte : sur des mots tirés de chaque vidéo, le mot prononcé est bien celui surligné en bleu ;
- zone de sécurité (haut 250 px, bas 400 px, droite 150 px) vérifiée avec le calque `safe`.

## Droits et mentions
- **Musiques** : Mixkit, « Stock Music Free License » — usage commercial et publicités en ligne autorisés, sans attribution.
  Interdits : TV/radio, CD/DVD, jeux vidéo, dépôt sur Content ID. Détails : `music/CREDITS.md`.
- **Voix et bruitages** : ElevenLabs (voix « Hugo »). Ils ont été générés sur le **forfait gratuit**, qui n'accorde pas la licence
  commerciale et demande de créditer ElevenLabs. Avant diffusion publicitaire, passer à un forfait payant (Starter ou plus)
  et vérifier auprès d'ElevenLabs si les fichiers déjà générés sont couverts ou s'il faut les régénérer (≈ 1 900 crédits,
  mêmes textes : `scripts/build_timeline.py` recale alors tout automatiquement).
- Maquettes 100 % fictives (« Menuiserie Exemple », « Maison Exemple », « Le Bistrot Exemple »), marquées « Maquette de démonstration » ;
  carte marquée « Schéma indicatif ». Aucune enseigne réelle, aucun visage, aucun avis ni chiffre inventé, pas de webproagency.fr.

## Crédits ElevenLabs consommés
Voix : 1 634 · Bruitages : 286 · **Total : 1 920** (une seule prise par vidéo, tout est en cache).
