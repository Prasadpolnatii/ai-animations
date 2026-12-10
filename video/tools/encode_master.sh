#!/usr/bin/env bash
# usage: encode_master.sh NAME INPUT   -> out/v2/final/NAME_1080.mp4 (CRF 16) + NAME_4k.mp4 (Lanczos 2x, CRF 17)
# one decode, one colour conversion (source range/matrix -> limited-range BT.709), video only
set -u
cd /home/user/ai-animations/video/out/v2/final
N=$1; IN=$2; T0=$(date +%s)
exec 9>/tmp/encode_master.lock
flock -n 9 || { echo "another encode is running"; exit 1; }
TAGS="-color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709"
ffmpeg -nostdin -v error -stats -y -i "$IN" -filter_complex \
 "[0:v]scale=in_range=auto:out_range=tv:in_color_matrix=auto:out_color_matrix=bt709,format=yuv420p,split=2[hd][u];[u]scale=3840:2160:flags=lanczos,format=yuv420p[uhd]" \
 -map "[hd]" -an -c:v libx264 -preset medium -crf 16 -pix_fmt yuv420p $TAGS -movflags +faststart ${N}_1080.mp4 \
 -map "[uhd]" -an -c:v libx264 -preset medium -crf 17 -pix_fmt yuv420p $TAGS -movflags +faststart ${N}_4k.mp4 > ${N}.log 2>&1
rc=$?
echo "$N exit=$rc in $(( $(date +%s)-T0 ))s" | tee -a ${N}.log
