#!/usr/bin/env bash
# Master the rendered video's soundtrack: two-pass EBU R128 loudness normalisation to -15 LUFS
# with a -1.5 dBTP true-peak ceiling (YouTube-safe). The picture is copied untouched.
#
#   bash scripts/master.sh out/twelve-apostles-raw.mp4 out/twelve-apostles.mp4
#
# Narration, effects and the score can stack for a moment; this keeps those moments clean
# instead of turning the whole mix down.
set -euo pipefail
in="$1"
out="$2"
# TP / LIMIT can be tightened when a master lands too close to the ceiling, e.g.
#   TP=-2.0 LIMIT=0.7 bash scripts/master.sh in.mp4 out.mp4
target="I=-15:TP=${TP:--1.5}:LRA=11"
# A fast limiter catches the brief stacks first; loudnorm (true-peak aware) does the rest.
limiter="alimiter=limit=${LIMIT:-0.8}:attack=3:release=60:level=false"

stats=$(ffmpeg -hide_banner -nostats -i "$in" -af "$limiter,loudnorm=$target:print_format=json" -f null - 2>&1 | sed -n '/^{/,/^}/p')
get() { printf '%s' "$stats" | python3 -c "import json,sys; print(json.load(sys.stdin)['$1'])"; }

mode=$(ffmpeg -hide_banner -nostats -y -i "$in" -map 0:v -map 0:a -c:v copy -c:a aac -b:a 256k -ar 48000 \
  -af "$limiter,loudnorm=$target:measured_I=$(get input_i):measured_TP=$(get input_tp):measured_LRA=$(get input_lra):measured_thresh=$(get input_thresh):offset=$(get target_offset):print_format=json" \
  "$out" 2>&1 | sed -n '/^{/,/^}/p' | python3 -c "import json,sys; print(json.load(sys.stdin)['normalization_type'])")
echo "loudnorm mode: $mode"
ffmpeg -hide_banner -nostats -i "$out" -af ebur128=peak=true:framelog=quiet -f null - 2>&1 | grep -E "I:|Peak:"
