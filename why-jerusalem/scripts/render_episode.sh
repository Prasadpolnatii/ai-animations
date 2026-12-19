#!/usr/bin/env bash
# Render the full episode in parts, then join and loudness-normalise for YouTube.
#
#   scripts/render_episode.sh                 # every part, then join
#   scripts/render_episode.sh c3 c5           # re-render only these parts, then join
#   JOIN_ONLY=1 scripts/render_episode.sh     # just join existing parts
#
# Parts: ColdOpen c1 c2 c3 c4 c5 c6 c7  ->  out/parts/<part>.mp4
# Final: out/why-jerusalem.mp4 (H.264, AAC 48 kHz, -14 LUFS integrated, -1.5 dBTP)
set -euo pipefail
cd "$(dirname "$0")/.."
ALL=(ColdOpen c1 c2 c3 c4 c5 c6 c7)
PARTS=("${@:-${ALL[@]}}")
CONC=${CONCURRENCY:-4}
mkdir -p out/parts

if [ -z "${JOIN_ONLY:-}" ]; then
  node scripts/scan_broll.mjs
  ./scripts/fetch_sat.sh
  npx remotion bundle src/index.ts --out-dir out/bundle >/dev/null
  for p in "${PARTS[@]}"; do
    id=$p; [ "$p" != ColdOpen ] && id="Chapter-$p"
    echo "== rendering $id"
    npx remotion render out/bundle "$id" "out/parts/$p.mp4" \
      --concurrency="$CONC" --crf=17 --x264-preset=medium --audio-codec=aac --audio-bitrate=320k --log=error
  done
fi

: > out/parts/list.txt
for p in "${ALL[@]}"; do
  [ -f "out/parts/$p.mp4" ] && echo "file '$(pwd)/out/parts/$p.mp4'" >> out/parts/list.txt
done
ffmpeg -y -loglevel error -f concat -safe 0 -i out/parts/list.txt -c:v copy \
  -af loudnorm=I=-14:TP=-1.5:LRA=11 -ar 48000 -c:a aac -b:a 256k -movflags +faststart out/why-jerusalem.mp4
ffprobe -v error -show_entries format=duration -of default=nw=1 out/why-jerusalem.mp4
echo "wrote out/why-jerusalem.mp4"
