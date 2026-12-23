#!/usr/bin/env bash
# Grade a rendered frame sequence and encode it: lamp bloom, a wide haze, vignette, fine grain.
#
#   bash scripts/grade.sh out/shot01 public/shots/shot01.mp4 [first-frame]
#   bash scripts/grade.sh out/pictures-raw.mp4 public/shots/story.mp4        # or a video
set -euo pipefail
in="$1"
out="$2"
start="${3:-0}"
if [ -d "$in" ]; then
  probe="$in/$(printf %04d "$start").png"
  input=(-framerate 30 -start_number "$start" -i "$in/%04d.png")
  read=""
else
  probe="$in"
  input=(-i "$in")
  read="scale=in_color_matrix=bt709:in_range=tv,"  # ffmpeg would guess bt601 at this size and shift the reds
fi
w=$(ffprobe -v error -select_streams v -show_entries stream=width -of csv=p=0 "$probe" | head -1 | tr -d ,)
s=$(python3 -c "print($w/540)")
b1=$(python3 -c "print(7*$s)")
b2=$(python3 -c "print(38*$s)")
mkdir -p "$(dirname "$out")"
ffmpeg -loglevel error -y "${input[@]}" -filter_complex "
  [0:v]${read}format=gbrp,split=3[base][a][b];
  [a]curves=all='0/0 0.62/0 0.85/0.55 1/1',gblur=sigma=$b1[glow];
  [b]curves=all='0/0 0.45/0 1/0.9',gblur=sigma=$b2,colorchannelmixer=rr=1.0:gg=0.80:bb=0.55[haze];
  [base][glow]blend=all_mode=screen:all_opacity=0.32[c];
  [c][haze]blend=all_mode=screen:all_opacity=0.40[d];
  [d]vignette=angle=0.40,eq=contrast=1.03:saturation=1.12,noise=alls=5:allf=t,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[v]" \
  -map "[v]" -c:v libx264 -crf "${CRF:-14}" -preset medium -colorspace bt709 -color_primaries bt709 -color_trc bt709 "$out"
