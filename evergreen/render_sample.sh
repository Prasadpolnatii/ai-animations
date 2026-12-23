#!/bin/bash
# render_sample.sh OUTDIR [music.wav]  -> OUTDIR/evergreen_sample.mp4   (finished shots are reused, so it can be re-run)
set -e -o pipefail; D="$(cd "$(dirname "$0")" && pwd)"; O=${1:?output directory}; mkdir -p "$O"; export TITLE="$D/assets/title.gray"
for s in A B C D E F; do [ -f "$O/$s.mp4" ] || { "$D/render_shot.sh" $s "$O/$s.part.mp4"; mv "$O/$s.part.mp4" "$O/$s.mp4"; }; done
"$D/finish.sh" "$O" "$2"
