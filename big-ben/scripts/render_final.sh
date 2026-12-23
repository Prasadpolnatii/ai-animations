#!/usr/bin/env bash
# The full 1080x1920 film, from nothing to a mastered file. Safe to stop and restart.
# Works in out/final, so the preview's pictures stay as they are.
#   PYTHON=path/to/python bash scripts/render_final.sh
set -euo pipefail
cd "$(dirname "$0")/.."
F=out/final
mkdir -p "$F/public/plates" "$F/public/shots"
cp -r public/audio public/fonts "$F/public/"
cp public/plates/sky.jpg "$F/public/plates/"

# checked side by side at full size: 6 samples matches 10 here, and 8 matches 16 for the stills
bash scripts/render_shot.sh shot01 "$F/shot01" --width 1080 --height 1920 --samples 6
[ "$(ls "$F"/shot01/*.png | wc -l)" = 120 ] || { echo "hook frames missing"; exit 1; }
bash scripts/render_plates.sh "$F/public/plates" --width 1296 --samples 8

bash scripts/grade.sh "$F/shot01" "$F/public/shots/shot01.mp4"
npx remotion bundle --public-dir="$F/public" --out-dir="$F/bundle" --log=error
npx remotion render "$F/bundle" Pictures "$F/pictures-raw.mp4" --crf=12 --color-space=bt709 --concurrency=3
bash scripts/grade.sh "$F/pictures-raw.mp4" "$F/public/shots/story.mp4"
npx remotion bundle --public-dir="$F/public" --out-dir="$F/bundle" --log=error
npx remotion render "$F/bundle" BigBen "$F/raw.mp4" --crf=16 --color-space=bt709 --concurrency=3
bash scripts/master.sh "$F/raw.mp4" out/big-ben-1080x1920.mp4
echo "FINAL READY"
