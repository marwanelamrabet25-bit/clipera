#!/usr/bin/env bash
# Usage : scripts/stills3.sh w01 "250 560 700"  → build/apercu_images/w01.jpg (3 images fixes côte à côte)
set -e; v=$1; frames=$2; mkdir -p build/stills build/apercu_images
files=()
for f in $frames; do npx remotion still src/index.ts $v build/stills/${v}_f$f.png --frame=$f --log=error ${SAFE:+--props='{"safe":true}'}; files+=(build/stills/${v}_f$f.png); done
python3 - "$v" "${files[@]}" <<'PY'
import sys; from PIL import Image
v=sys.argv[1]; fs=sys.argv[2:]; W,H,G=540,960,16
ims=[Image.open(f).convert('RGB').resize((W,H), Image.LANCZOS) for f in fs]
sheet=Image.new('RGB',(W*len(ims)+G*(len(ims)-1),H),(24,26,30))
for i,im in enumerate(ims): sheet.paste(im,(i*(W+G),0))
sheet.save(f'build/apercu_images/{v}.jpg', quality=90)
PY
echo "build/apercu_images/$v.jpg"
