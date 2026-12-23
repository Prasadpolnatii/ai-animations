#!/bin/bash
# render_shot.sh SHOT OUT.mp4 [W H SPP STEP]   -> near-lossless intermediate
set -e -o pipefail; D="$(cd "$(dirname "$0")" && pwd)"; W=${3:-1920}; H=${4:-1080}; SPP=${5:-4}; STEP=${6:-1}
"$D/build/evergreen" --shot "$1" --size $W $H --spp $SPP --step $STEP ${TITLE:+--title "$TITLE"} ${FROM:+--from $FROM} ${TO:+--to $TO} --pipe \
 | ffmpeg -v error -y -f rawvideo -pix_fmt rgb24 -s ${W}x${H} -r $((24/STEP)) -i - -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p10le" -c:v libx264 -preset medium -crf ${CRF:-10} -profile:v high10 \
   -color_primaries bt709 -color_trc bt709 -colorspace bt709 "$2"
