#!/usr/bin/env bash
# Removes the generator's corner sparkle from b-roll clips (1280x720).
#  1. invert the fixed semi-transparent overlay (alpha in sparkle_alpha.npy)
#  2. track the copy baked into the source still as it moves with the camera
#  3. full-frame sweep that only edits where undoing the overlay provably fits
# usage: scripts/broll_clean/run.sh <in_dir> <out_dir>   (needs python3 + numpy + scipy)
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd); in=$1; out=$2; tmp=$(mktemp -d)
mkdir -p "$out" "$tmp/a" "$tmp/b"
for f in "$in"/*.mp4; do
  n=$(basename "$f")
  python3 -I "$here/1_fixed_overlay.py" apply "$here/sparkle_alpha.npy" "$f" "$tmp/a/$n"
  python3 -I "$here/2_track_moving.py" "$here/sparkle_alpha.npy" "$tmp/a/$n" "$tmp/b/$n" /dev/null
  python3 -I "$here/3_validated_sweep.py" "$here/sparkle_alpha.npy" "$tmp/b/$n" "$out/$n"
done
rm -rf "$tmp"
