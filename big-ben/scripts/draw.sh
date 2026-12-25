#!/usr/bin/env bash
# Draw some of the film's Blender pictures at full size, one after another with every core. Safe to stop and restart.
#
#   PYTHON=path/to/python bash scripts/draw.sh 2160 "gears gears_0003,gears_0011" "shot01 0,20,40" "belfry bells_a_rest --view a"
#
# scripts/split.py shares all pictures between computers; they land in out/2160/shot1 and out/2160/plates.
set -euo pipefail
cd "$(dirname "$0")/.."
width="$1"; shift
out="out/$width"; mkdir -p "$out/log"
for job in "$@"; do
  read -r scene names extra <<< "$job"
  case "$scene" in
    shot01) set -- --out "$out/shot1" --width "$width" --height $((width * 16 / 9)) --samples 6 --frames "$names" ;;
    sky) "${PYTHON:-python3}" blender/sky.py $(((width + 1079) / 1080)) "$out/plates"; continue ;;
    *) set -- --out "$out/plates" --width $((width * 6 / 5)) --samples 8 --only "$names" ;;   # 1.2x, so camera moves stay sharp
  esac
  # shellcheck disable=SC2086
  "${PYTHON:-python3}" "blender/$scene.py" "$@" $extra --skip-existing > "$out/log/$scene-$$.log" 2>&1 || { tail -20 "$out/log/$scene-$$.log"; exit 1; }
  grep -hE "^(plate|frame) " "$out/log/$scene-$$.log" || true
done
