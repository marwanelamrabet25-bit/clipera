#!/usr/bin/env bash
# Chaîne complète : rendu image (muet) → mixage audio → assemblage export/ → contrôles.
# Usage : scripts/render.sh [v1 v2 …]   (toutes les vidéos par défaut)
set -euo pipefail
cd "$(dirname "$0")/.."
vids=${*:-v1 v2 v3 v4 v5}
mkdir -p build/video
for v in $vids; do
  npx remotion render src/index.ts $v build/video/$v.mp4 --muted --codec=h264 --crf=12 \
    --pixel-format=yuv420p --color-space=bt709 --concurrency=4 --log=error
done
scripts/covers.sh $vids
python3 scripts/mix.py $vids
scripts/export.sh $vids
python3 scripts/verify.py
