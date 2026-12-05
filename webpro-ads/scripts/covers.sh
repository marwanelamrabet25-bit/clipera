#!/usr/bin/env bash
# Couvertures 1080×1920 : image clé sans sous-titres + titre d'accroche + logo → build/covers/vN.png
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p build/covers
declare -A T=([v1]="Ici, on a du|savoir-faire." [v2]="Vos futurs clients|vous cherchent." [v3]="Un site|à votre image." [v4]="21 h… toujours|rien posté ?" [v5]="Une agence|d'ici.")
declare -A F=([v1]=1110 [v2]=700 [v3]=950 [v4]=1180 [v5]=830)
for v in ${*:-v1 v2 v3 v4 v5}; do
  npx remotion still src/index.ts $v build/covers/$v.png --frame=${F[$v]} --log=error \
    --props="$(python3 -c "import json,sys;print(json.dumps({'cover':sys.argv[1]}))" "${T[$v]}")"
done
