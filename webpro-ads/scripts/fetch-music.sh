#!/usr/bin/env bash
set -e; cd "$(dirname "$0")/../music"
for p in v1:599 v2:1167 v3:744 v4a:22 v4b:729 v5:79 \
         w01:104 w02:1168 w03:173 w04:175 w05:33 w06:440 w07:102 w08:473 w10:646 w11:617 \
         x1:34 x2:474 x3:480 x4:726 x5:32; do
  n=${p%%:*}; id=${p##*:}; [ -f $n.mp3 ] || curl -sf -o $n.mp3 https://assets.mixkit.co/music/$id/$id.mp3
done
