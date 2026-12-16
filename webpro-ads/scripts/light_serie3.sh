#!/usr/bin/env bash
# Lighter H.264 copies of the series-3 masters, sent one by one (no ZIP).
# Same settings as series 2: CRF 16, peak 16 Mb/s, 60 fps, BT.709; audio copied unchanged.
# Usage: bash scripts/light_serie3.sh [03 01 ...]   (default: every master present)
set -euo pipefail
cd "$(dirname "$0")/.."
S=export/serie3
mkdir -p "$S/a_telecharger"
want=("$@")
for f in "$S"/avec_musique/WEBPRO_S3_*.mp4; do
  [ -e "$f" ] || continue
  b=$(basename "$f")
  if [ ${#want[@]} -gt 0 ]; then
    n=${b#WEBPRO_S3_}; n=${n%%_*}
    printf '%s\n' "${want[@]}" | grep -qx "$n" || continue
  fi
  out="$S/a_telecharger/$b"
  [ -s "$out" ] && [ "$out" -nt "$f" ] && continue
  ffmpeg -v error -y -i "$f" -map 0:v:0 -map 0:a:0 \
    -c:v libx264 -preset slow -crf 16 -maxrate 16M -bufsize 32M -profile:v high -level 4.2 \
    -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv \
    -c:a copy -movflags +faststart \
    -metadata title="$(ffprobe -v error -show_entries format_tags=title -of csv=p=0 "$f")" "$out"
  ls -l "$out"
done
