#!/usr/bin/env bash
# Usage: prepare-media.sh <source.mp4> <deep-filter binary>
# Denoises the voice, enhances the footage and writes voice-reactive data.
set -euo pipefail
SRC=$(realpath "$1"); DF=$(realpath "$2"); cd "$(dirname "$0")/.."
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT; mkdir -p public/media
video() {
  ffmpeg -v error -y -i "$SRC" -an -vf "fps=30,hqdn3d=2:1.5:4:4,scale=1280:720:flags=lanczos,unsharp=5:5:0.6,eq=contrast=1.05:saturation=1.08:gamma=1.04,format=yuv420p" \
    -c:v libx264 -preset veryfast -crf 17 -g 30 public/media/footage.mp4
}
voice() {
  ffmpeg -v error -y -i "$SRC" -ac 1 -ar 48000 -af highpass=f=110 -c:a pcm_s16le "$T/in.wav"
  "$DF" -o "$T/dn" "$T/in.wav" >/dev/null 2>&1
  local C="equalizer=f=350:t=q:w=1.2:g=-3,equalizer=f=2800:t=q:w=0.9:g=4,highshelf=f=5000:g=2,acompressor=threshold=-30dB:ratio=3:attack=8:release=160:makeup=6dB,deesser=i=0.2"
  local M; M=$(ffmpeg -hide_banner -i "$T/dn/in.wav" -af "$C,loudnorm=I=-16:TP=-1.5:LRA=9:print_format=json" -f null - 2>&1 | sed -n '/^{/,/^}/p')
  g() { echo "$M" | grep "\"$1\"" | cut -d'"' -f4; }
  ffmpeg -v error -y -i "$T/dn/in.wav" -af "$C,loudnorm=I=-16:TP=-1.5:LRA=9:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset)" -ar 48000 public/media/voice.wav
  python3 scripts/analyze-voice.py public/media/voice.wav src/voice.json
}
video & v=$!; voice & a=$!; wait $v; wait $a
