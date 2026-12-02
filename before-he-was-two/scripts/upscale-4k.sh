#!/usr/bin/env bash
# Upscale the mastered 1080p video 2x (1920x1080 -> 3840x2160, 1080x1920 -> 2160x3840) for YouTube (a 4K upload gets YouTube's
# high-bitrate VP9/AV1 stream, even at 1080p playback). Lanczos, H.264 High 5.1, yuv420p, tagged
# bt709 (the 1080p master is rendered with --color-space=bt709, so no matrix conversion happens).
# The mastered audio is copied untouched.
#
#   bash scripts/upscale-4k.sh out/paul-wide-1080p.mp4 out/paul-wide-4k.mp4
#   BITRATE=18M bash scripts/upscale-4k.sh ...   # a fixed average bitrate instead of CRF 16
#                                                 # (18M keeps a 2:43 video under 400 MiB)
set -euo pipefail
if [ -n "${BITRATE:-}" ]; then rate=(-b:v "$BITRATE" -maxrate 32M -bufsize 44M); else rate=(-crf 16); fi
in="$1"
out="$2"
ffmpeg -hide_banner -y -i "$in" \
  -vf "scale=iw*2:ih*2:flags=lanczos+accurate_rnd+full_chroma_int,format=yuv420p" \
  -c:v libx264 -preset slow "${rate[@]}" -profile:v high -level:v 5.1 -pix_fmt yuv420p \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv \
  -c:a copy -movflags +faststart "$out"
ffprobe -v error -show_entries stream=codec_name,width,height,pix_fmt,color_space,color_primaries,color_transfer,bit_rate -of compact "$out"
