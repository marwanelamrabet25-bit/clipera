#!/usr/bin/env bash
# Usage : scripts/sheet.sh v1 "114 312 620" sortie.png  → rend des images fixes et les assemble en planche
set -e; v=$1; frames=$2; out=$3; mkdir -p build/stills
files=()
for f in $frames; do npx remotion still src/index.ts $v build/stills/${v}_$f.png --frame=$f --log=error ${SAFE:+--props='{"safe":true}'}; files+=(build/stills/${v}_$f.png); done
python3 - "$out" "${files[@]}" <<'PY'
import sys; from PIL import Image, ImageDraw
out=sys.argv[1]; fs=sys.argv[2:]; ims=[Image.open(f).convert('RGB').resize((432,768)) for f in fs]
sheet=Image.new('RGB',(432*len(ims)+10*(len(ims)-1),768),(30,30,30))
for i,im in enumerate(ims): sheet.paste(im,(i*442,0))
sheet.save(out)
PY
