#!/usr/bin/env bash
# Builds the single-download ZIP for series 2 (under the 500 MiB sending limit).
# Videos are re-encoded from the masters in export/serie2/avec_musique/ to a lighter
# H.264 (CRF 16, peak 16 Mb/s, 60 fps, BT.709); the audio track is copied unchanged.
set -euo pipefail
cd "$(dirname "$0")/.."
S=export/serie2
mkdir -p "$S/diffusion"
for f in "$S"/avec_musique/WEBPRO_S2_*.mp4; do
  out="$S/diffusion/$(basename "$f")"
  [ -s "$out" ] && [ "$out" -nt "$f" ] && continue
  ffmpeg -v error -y -i "$f" -map 0:v:0 -map 0:a:0 \
    -c:v libx264 -preset slow -crf 16 -maxrate 16M -bufsize 32M -profile:v high -level 4.2 \
    -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv \
    -c:a copy -movflags +faststart \
    -metadata title="$(ffprobe -v error -show_entries format_tags=title -of csv=p=0 "$f")" "$out"
done
STAGE=$(mktemp -d)/WEBPRO_serie2_15_videos
mkdir -p "$STAGE/videos" "$STAGE/couvertures"
cp "$S"/diffusion/*.mp4 "$STAGE/videos/"
cp "$S"/couvertures/*.jpg "$STAGE/couvertures/"
cp "$S/DESCRIPTIONS_FACEBOOK.md" "$S/CREDITS_MUSIQUE.md" "$STAGE/"
cp ZIP_LISEZMOI_SERIE2.md "$STAGE/LISEZMOI.md"
rm -f export/WEBPRO_serie2_15_videos.zip
(cd "$(dirname "$STAGE")" && zip -q -0 -r "$OLDPWD/export/WEBPRO_serie2_15_videos.zip" WEBPRO_serie2_15_videos)
rm -rf "$(dirname "$STAGE")"
ls -l export/WEBPRO_serie2_15_videos.zip
