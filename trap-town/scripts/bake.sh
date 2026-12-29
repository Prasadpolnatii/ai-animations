#!/usr/bin/env bash
# The town as pictures on card (assets/town): the view from the one point where the trick works, in layers, and where to cut. Needed again only when the town changes.
#
#   OIDN=... bash scripts/bake.sh [WIDTH]        about four minutes for 1872
set -euo pipefail
cd "$(dirname "$0")/.."; W="${1:-1872}"; H=$((W * 16 / 9)); d="${TMPDIR:-/tmp}/bake-town"; rm -rf "$d"; mkdir -p "$d" assets/town; export SET=town WIDE=1.3
for l in 9 2 1 0; do LENS_SPP=20 LAYER=$l BAKE=$d/p$l.bin build/lens still $d/p$l.jpg $W $H 0; done
for m in 1 2 3 4 5; do LENS_SPP=8 LENS_BOUNCES=0 MASK=$m build/lens still $d/m$m.jpg $W $H 0; done
python3 scripts/bake.py "$d" assets/town
