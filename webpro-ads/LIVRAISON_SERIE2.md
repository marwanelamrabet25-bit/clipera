# WebPro Agency — série 2 : 15 publicités verticales

Le contenu de ce dossier se régénère avec `scripts/render.sh w01 … w15`, qui écrit dans `export/serie2/`.

| Dossier | Contenu |
|---|---|
| `avec_musique/` | Les 15 vidéos finales. MP4 H.264, 1080×1920, 60 i/s, BT.709. Audio AAC 320 kb/s, 48 kHz, −14 LUFS, crête ≤ −1 dBTP. |
| `sans_musique/` | Les mêmes vidéos, avec la voix et les bruitages seulement, à la même norme sonore. |
| `stems/<vidéo>/` | `voix.wav`, `bruitages.wav` et `musique.wav` (WAV 48 kHz), au même gain que le mixage final. |
| `couvertures/` | Une couverture par vidéo, en PNG et en JPEG 1080×1920. |
| `DESCRIPTIONS_FACEBOOK.md` | Un texte prêt à publier par vidéo, avec les coordonnées et les hashtags. |

| # | Fichier | Durée | Musique (Mixkit) |
|---|---|---|---|
| 1 | `WEBPRO_S2_01_votre-site-reste-ouvert` | 17,8 s | These Nights — Ahjay Stelino |
| 2 | `WEBPRO_S2_02_un-seul-bouton` | 14,8 s | Coffee or Tea — Michael Ramir C. |
| 3 | `WEBPRO_S2_03_un-coup-de-vieux` | 15,5 s | Better Times are Coming — A. M. |
| 4 | `WEBPRO_S2_04_d-abord-sur-un-telephone` | 14,8 s | Digital Clouds — A. M. |
| 5 | `WEBPRO_S2_05_sans-bouger-de-chez-vous` | 15,9 s | Motivating Mornings — Ahjay Stelino |
| 6 | `WEBPRO_S2_06_vos-realisations` | 14,2 s | Infinity — Arulo |
| 7 | `WEBPRO_S2_07_toute-la-semaine` | 17,2 s | Stylz — Ahjay Stelino |
| 8 | `WEBPRO_S2_08_un-bon-reel` | 14,5 s | Talent in the Air — Diego Nava |
| 9 | `WEBPRO_S2_09_vos-couleurs-votre-style` | 15,1 s | House 02 — Lily J |
| 10 | `WEBPRO_S2_10_restaurateurs` | 15,0 s | Groovy Jazz — Francisco Alvear |
| 11 | `WEBPRO_S2_11_artisans` | 17,8 s | Wind Leaves — Eugenio Mininni |
| 12 | `WEBPRO_S2_12_commercants` | 14,4 s | Pop Track 03 — Lily J |
| 13 | `WEBPRO_S2_13_independants` | 14,9 s | Close Up — Michael Ramir C. |
| 14 | `WEBPRO_S2_14_on-peut-se-rencontrer` | 15,4 s | Possible Dreams — Eugenio Mininni |
| 15 | `WEBPRO_S2_15_un-seul-interlocuteur` | 15,1 s | The Journey — Ahjay Stelino |

Chaque vidéo a sa propre musique. Les vidéos 9, 12, 13, 14 et 15 reprennent des morceaux de la série 1.

## Contrôles effectués (`scripts/verify.py`)

- Format, cadence, espace colorimétrique et durée exacte.
- Loudness mesurée sur les fichiers encodés (ebur128) : −14 LUFS intégré, crête vraie ≤ −1 dBTP.
- Calage audio/image vérifié par intercorrélation avec le mixage source.
- Aucun sous-titre. Les titres animés sont calés sur les horodatages réels des mots de la voix.
- Zone de sécurité (250 px en haut, 400 px en bas, 150 px à droite) vérifiée image par image avec le calque `safe`.

## Contenu

- Toutes les maquettes sont fictives (« Boutique Exemple », « Menuiserie Exemple », « Le Bistrot Exemple », « Atelier Exemple », « Artisan Exemple », « Salon Exemple ») et portent la mention « Maquette de démonstration ». La carte du Doubs porte « Schéma indicatif ».
- Il n'y a aucune enseigne réelle, aucun visage, aucun avis, aucun chiffre ou résultat inventé et aucune promesse de classement Google. Le site webproagency.fr n'apparaît pas.
- Les sites se font à distance. Le rendez-vous en personne n'est évoqué que pour les réseaux sociaux (vidéo 14), « selon vos besoins ».

## Droits et mentions

- **Musiques** : Mixkit, sous la licence « Stock Music Free License ». L'usage commercial et la publicité en ligne sont autorisés, sans attribution. Sont interdits : la TV et la radio, les CD et DVD, les jeux vidéo et le dépôt sur Content ID. Détails dans `CREDITS_MUSIQUE.md`.
- **Voix et bruitages** : ElevenLabs, voix « Hugo ». Ils ont été générés sur le **forfait gratuit**, qui n'accorde pas la licence commerciale et demande de créditer ElevenLabs. Avant toute diffusion publicitaire, il faut passer à un forfait payant (Starter ou plus) et vérifier auprès d'ElevenLabs si les fichiers déjà générés sont couverts.

## Crédits ElevenLabs consommés (série 2)

- Voix : **2 563 crédits**, conformes à l'estimation, avec une seule prise par vidéo.
- Bruitages : **0 crédit**, les 11 bruitages en cache ayant été réutilisés.
