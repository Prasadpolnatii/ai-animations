#!/usr/bin/env bash
# Master the rendered video's soundtrack: two-pass EBU R128 loudness normalisation to -15 LUFS
# with a -1.5 dBTP true-peak ceiling (YouTube-safe). The picture is copied untouched.
#
#   bash scripts/master.sh out/1080/raw.mov out/smaller-giant-1080x1920.mp4
#
# Narration, effects and the score can stack for a moment; this keeps those moments clean
# instead of turning the whole mix down.
set -euo pipefail
in="$1"
out="$2"
target="I=-15:TP=-2.4:LRA=11"
# A fast limiter catches the brief stacks first; loudnorm (true-peak aware) does the rest.
limiter="alimiter=limit=0.64:attack=3:release=60:level=false"

stats=$(ffmpeg -hide_banner -nostats -i "$in" -vn -af "$limiter,loudnorm=$target:print_format=json" -f null - 2>&1 | sed -n '/^{/,/^}/p')
get() { printf '%s' "$stats" | python3 -c "import json,sys; print(json.load(sys.stdin)['$1'])"; }

mode=$(ffmpeg -hide_banner -nostats -y -i "$in" -map 0:v -map 0:a -c:v copy -c:a aac -b:a 256k -ar 48000 \
  -af "$limiter,loudnorm=$target:measured_I=$(get input_i):measured_TP=$(get input_tp):measured_LRA=$(get input_lra):measured_thresh=$(get input_thresh):offset=$(get target_offset):print_format=json" \
  -movflags +faststart "$out" 2>&1 | sed -n '/^{/,/^}/p' | python3 -c "import json,sys; print(json.load(sys.stdin)['normalization_type'])")
echo "loudnorm mode: $mode"
ffmpeg -hide_banner -nostats -i "$out" -vn -af ebur128=peak=true:framelog=quiet -f null - 2>&1 | grep -E "I:|Peak:"
