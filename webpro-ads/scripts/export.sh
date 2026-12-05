#!/usr/bin/env bash
# Assemble les livrables dans export/ à partir de build/video (images) et build/audio (mixages).
# Usage : scripts/export.sh v1 v2 …
set -euo pipefail
cd "$(dirname "$0")/.."
declare -A NAME=([v1]=01_savoir-faire [v2]=02_vos-clients-vous-cherchent [v3]=03_un-site-a-votre-image [v4]=04_21-heures [v5]=05_une-agence-d-ici)
mkdir -p export/avec_musique export/sans_musique export/stems export/couvertures
for v in "$@"; do
  n=${NAME[$v]}
  for kind in mix nomusic; do
    dir=$([ $kind = mix ] && echo avec_musique || echo sans_musique)
    suffix=$([ $kind = mix ] && echo "" || echo "_sans-musique")
    ffmpeg -v error -y -i build/video/$v.mp4 -i build/audio/${v}_$kind.wav -map 0:v:0 -map 1:a:0 \
      -c:v copy -c:a aac -b:a 320k -ar 48000 -ac 2 -movflags +faststart -shortest \
      -metadata title="WebPro Agency – ${n#*_}" export/$dir/WEBPRO_${n}${suffix}.mp4
  done
  mkdir -p export/stems/$n
  for s in voix bruitages musique; do cp build/audio/${v}_$s.wav export/stems/$n/$s.wav; done
  # couverture (scripts/covers.sh) : PNG + JPEG
  cp build/covers/$v.png export/couvertures/WEBPRO_${n}_couverture.png
  ffmpeg -v error -y -i build/covers/$v.png -q:v 2 export/couvertures/WEBPRO_${n}_couverture.jpg
done
cp LIVRAISON.md export/LISEZMOI.md
cp music/CREDITS.md export/CREDITS_MUSIQUE.md
cp DESCRIPTIONS_FACEBOOK.md export/DESCRIPTIONS_FACEBOOK.md
