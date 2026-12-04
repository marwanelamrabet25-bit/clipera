#!/usr/bin/env bash
set -e; cd "$(dirname "$0")/../music"
for p in v1:599 v2:1167 v3:744 v4a:22 v4b:729 v5:79; do n=${p%%:*}; id=${p##*:}; [ -f $n.mp3 ] || curl -sf -o $n.mp3 https://assets.mixkit.co/music/$id/$id.mp3; done
