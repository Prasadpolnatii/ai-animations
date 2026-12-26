#!/usr/bin/env bash
# Draw the film's pictures. Safe to stop and restart: frames already there are kept.
#
#   bash scripts/pictures.sh 1080            # 1080x1920 -> out/1080/pictures/NNNNN.jpg
#   bash scripts/pictures.sh 2160            # 4K, 2160x3840
#   bash scripts/pictures.sh 1080 300 420    # only these frames
#
# Each scene shapes its people, trees and rocks the first time it is seen (up to a minute on four cores); they stay in cache/.
set -euo pipefail
cd "$(dirname "$0")/.."
width="${1:-1080}" last=$(python3 -c "import json; s=json.load(open('src/score.json')); print(round(s['duration']*s['fps'])-1)")
[ -x build/lens ] || OIDN="${OIDN:-$(bash scripts/tools.sh)}" bash lens/build.sh
out="out/$width/pictures"; mkdir -p "$out"
LENS_DETAIL="${LENS_DETAIL:-1}" LENS_SPP="${LENS_SPP:-$([ "$width" -gt 1500 ] && echo 5 || echo 8)}" build/lens frames "$out" "$width" $((width * 16 / 9)) "${2:-0}" "${3:-$last}"
