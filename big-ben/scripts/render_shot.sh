#!/usr/bin/env bash
# Render a Blender shot with one process per CPU core (faster here than one process with many threads).
# Re-running continues where it stopped.
#
#   PYTHON=/path/to/venv/bin/python bash scripts/render_shot.sh shot01 out/shot01 [extra args]
set -euo pipefail
shot="$1"; out="$2"; shift 2
n="${JOBS:-$(nproc)}"
mkdir -p "$out"
for i in $(seq 0 $((n - 1))); do
  "${PYTHON:-python3}" "blender/$shot.py" --out "$out" --threads 1 --part "$i/$n" --skip-existing "$@" > "$out/part$i.log" 2>&1 &
done
wait
grep -hE "Traceback|Error:" "$out"/part*.log || true
echo "$(ls "$out"/*.png | wc -l) frames in $out"
