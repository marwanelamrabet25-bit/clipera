#!/usr/bin/env bash
# Assemble les livrables dans export/ à partir de build/video (images) et build/audio (mixages).
# Usage : scripts/export.sh v1 v2 …
set -euo pipefail
cd "$(dirname "$0")/.."
declare -A NAME=([v1]=01_savoir-faire [v2]=02_vos-clients-vous-cherchent [v3]=03_un-site-a-votre-image [v4]=04_21-heures [v5]=05_une-agence-d-ici
  [w01]=S2_01_votre-site-reste-ouvert [w02]=S2_02_un-seul-bouton [w03]=S2_03_un-coup-de-vieux [w04]=S2_04_d-abord-sur-un-telephone
  [w05]=S2_05_sans-bouger-de-chez-vous [w06]=S2_06_vos-realisations [w07]=S2_07_toute-la-semaine [w08]=S2_08_un-bon-reel
  [w09]=S2_09_vos-couleurs-votre-style [w10]=S2_10_restaurateurs [w11]=S2_11_artisans [w12]=S2_12_commercants
  [w13]=S2_13_independants [w14]=S2_14_on-peut-se-rencontrer [w15]=S2_15_un-seul-interlocuteur
  [x1]=S3_01_votre-site-vitrine [x2]=S3_02_vos-reseaux-on-s-en-occupe [x3]=S3_03_avant-apres [x4]=S3_04_vos-questions [x5]=S3_05_l-offre-complete)
for v in "$@"; do
  n=${NAME[$v]}
  out=$([[ $v == w* ]] && echo export/serie2 || { [[ $v == x* ]] && echo export/serie3 || echo export; })
  mkdir -p $out/avec_musique $out/sans_musique $out/stems $out/couvertures
  for kind in mix nomusic; do
    dir=$([ $kind = mix ] && echo avec_musique || echo sans_musique)
    suffix=$([ $kind = mix ] && echo "" || echo "_sans-musique")
    ffmpeg -v error -y -i build/video/$v.mp4 -i build/audio/${v}_$kind.wav -map 0:v:0 -map 1:a:0 \
      -c:v copy -c:a aac -b:a 320k -ar 48000 -ac 2 -movflags +faststart -shortest \
      -metadata title="WebPro Agency – ${n##*_}" $out/$dir/WEBPRO_${n}${suffix}.mp4
  done
  mkdir -p $out/stems/$n
  for s in voix bruitages musique; do cp build/audio/${v}_$s.wav $out/stems/$n/$s.wav; done
  # couverture (scripts/covers.sh) : PNG + JPEG
  cp build/covers/$v.png $out/couvertures/WEBPRO_${n}_couverture.png
  ffmpeg -v error -y -i build/covers/$v.png -q:v 2 $out/couvertures/WEBPRO_${n}_couverture.jpg
done
cp LIVRAISON.md export/LISEZMOI.md
cp music/CREDITS.md export/CREDITS_MUSIQUE.md
cp DESCRIPTIONS_FACEBOOK.md export/DESCRIPTIONS_FACEBOOK.md
if [ -d export/serie2 ]; then
  cp LIVRAISON_SERIE2.md export/serie2/LISEZMOI.md
  cp music/CREDITS.md export/serie2/CREDITS_MUSIQUE.md
  cp DESCRIPTIONS_FACEBOOK_SERIE2.md export/serie2/DESCRIPTIONS_FACEBOOK.md
fi
if [ -d export/serie3 ]; then
  cp music/CREDITS.md export/serie3/CREDITS_MUSIQUE.md
  if [ -f LIVRAISON_SERIE3.md ]; then cp LIVRAISON_SERIE3.md export/serie3/LISEZMOI.md; fi
  if [ -f DESCRIPTIONS_FACEBOOK_SERIE3.md ]; then cp DESCRIPTIONS_FACEBOOK_SERIE3.md export/serie3/DESCRIPTIONS_FACEBOOK.md; fi
fi
