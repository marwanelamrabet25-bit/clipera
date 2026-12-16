#!/usr/bin/env bash
# Couvertures 1080×1920 : image clé sans sous-titres + titre d'accroche + logo → build/covers/vN.png
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p build/covers
declare -A T=([v1]="Ici, on a du|savoir-faire." [v2]="Vos futurs clients|vous cherchent." [v3]="Un site|à votre image." [v4]="21 h… toujours|rien posté ?" [v5]="Une agence|d'ici.")
declare -A F=([v1]=1110 [v2]=700 [v3]=950 [v4]=1180 [v5]=830)
# série 2 (« |demo » ajoute la mention « Maquette de démonstration »)
T+=([w01]="Boutique fermée ?|Site ouvert.|demo,fit" [w02]="Un seul bouton|pour vous appeler.|demo,fit" [w03]="Un coup de vieux ?|Remis à neuf.|demo,fit"
    [w04]="D'abord|sur un téléphone.|demo,fit" [w05]="Sans bouger|de chez vous.|fit" [w06]="Vos réalisations|en valeur.|demo"
    [w07]="Vos réseaux|toute la semaine.|demo" [w08]="Quelques secondes|pour donner envie.|demo,fit" [w09]="Vos couleurs.|Votre style.|demo"
    [w10]="Vos clients|trouvent tout.|demo" [w11]="Vos chantiers|parlent pour vous." [w12]="Faites vivre|votre boutique.|fit"
    [w13]="Votre présence|en ligne compte.|demo,fit" [w14]="Réseaux sociaux :|on peut se rencontrer." [w15]="Un seul|interlocuteur.")
F+=([w01]=560 [w02]=520 [w03]=520 [w04]=430 [w05]=530 [w06]=470 [w07]=540 [w08]=530 [w09]=300 [w10]=330 [w11]=370 [w12]=300 [w13]=540 [w14]=680 [w15]=470)
# série 3
T+=([x3]="Avant, après :|la différence se voit.|demo,fit")
F+=([x3]=2130)
for v in ${*:-v1 v2 v3 v4 v5}; do
  npx remotion still src/index.ts $v build/covers/$v.png --frame=${F[$v]} --log=error \
    --props="$(python3 -c "import json,sys;print(json.dumps({'cover':sys.argv[1]}))" "${T[$v]}")"
done
