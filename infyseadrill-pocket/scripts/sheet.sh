#!/usr/bin/env bash
# Quick look: scripts/sheet.sh out.png "0.5,1,1.5" [columns=4] [width=640] [sub=4]
set -euo pipefail; cd "$(dirname "$0")/.."
npm run -s build; rm -rf out/stills; node scripts/render.mjs stills "$2" "${4:-640}" "${5:-4}" | awk '{s+=$2} END {print NR" stills, "s/NR" ms each"}'
ffmpeg -v error -y -framerate 1 -pattern_type glob -i 'out/stills/*.png' -vf "tile=${3:-4}x$(( ( $(ls out/stills | wc -l) + ${3:-4} - 1 ) / ${3:-4} )):padding=6" -frames:v 1 "$1"
