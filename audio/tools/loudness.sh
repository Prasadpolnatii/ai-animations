#!/usr/bin/env bash
# Two-pass loudness normalisation of the pre-master to -14 LUFS / -1.5 dBTP (YouTube).
# A gentle 2:1 compressor first, so the loudness gain doesn't drive the limiter hard.
# usage: loudness.sh IN_PREMASTER.wav OUT_MASTER.wav
set -euo pipefail
in="$1"; out="$2"
comp="acompressor=threshold=-22dB:ratio=2:attack=15:release=150:knee=6"
target="I=-14:TP=-1.5:LRA=11"
m=$(ffmpeg -hide_banner -nostats -i "$in" -af "$comp,loudnorm=$target:print_format=json" -f null - 2>&1 | sed -n '/^{/,/^}/p')
get() { echo "$m" | python3 -c "import json,sys; print(json.load(sys.stdin)['$1'])"; }
ffmpeg -hide_banner -nostats -loglevel error -y -i "$in" -af \
  "$comp,loudnorm=$target:measured_I=$(get input_i):measured_TP=$(get input_tp):measured_LRA=$(get input_lra):measured_thresh=$(get input_thresh):offset=$(get target_offset):linear=true:print_format=summary" \
  -ar 48000 -c:a pcm_s24le "$out" 2> "${out%.wav}.loudnorm.log" || { cat "${out%.wav}.loudnorm.log"; exit 1; }
ffmpeg -hide_banner -nostats -i "$out" -af ebur128=peak=true -f null - 2>&1 | sed -n '/Summary:/,$p'
