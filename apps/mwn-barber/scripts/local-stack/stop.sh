#!/usr/bin/env bash
# Arrête les services lancés par start.sh (uniquement ceux-là, via leurs PID).
STATE="$(cd "$(dirname "$0")/../.." && pwd)/.local-stack"
for f in "$STATE"/*.pid; do
  [[ -f "$f" ]] || continue
  kill "$(cat "$f")" 2>/dev/null || true
  rm -f "$f"
done
