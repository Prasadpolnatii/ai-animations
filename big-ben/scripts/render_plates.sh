#!/usr/bin/env bash
# Render every still plate, four single-thread jobs at a time. Safe to stop and restart.
#   PYTHON=path/to/python bash scripts/render_plates.sh [out-dir] [extra args, e.g. --width 1296 --samples 24]
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=${1:-public/plates}; shift || true
mkdir -p "$OUT" out/logs
{
  echo "exterior parliament 0/1"
  echo "exterior city 0/1"
  for i in 0 1 2 3; do echo "gears gears 0,$i"; done | sed 's/0,\(.\)/\1\/4/'
  echo "strike strike 0/2"; echo "strike strike 1/2"
  for v in a b; do for i in 0 1 2; do echo "belfry bells_$v $i/3 --view $v"; done; done
  echo "page page 0/1"
  echo "plaque plaque 0/1"
} | xargs -P "${JOBS:-4}" -L 1 bash -c '
  scene=$0; only=$1; part=$2; shift 2
  log="out/logs/$only-${part/\//of}.log"
  "${PYTHON:-python3}" "blender/$scene.py" --only "$only" --part "$part" --threads 1 --skip-existing --out '"$OUT $*"' "$@" > "$log" 2>&1 || { echo "FAILED $only $part, see $log"; exit 1; }
  echo "done $only $part"'

# gather where things are in each picture, for the edit
python3 - "$OUT" <<'PY'
import json, pathlib, sys
out = pathlib.Path(sys.argv[1])
data = {p.stem: json.loads(p.read_text()) for p in sorted(out.glob("*.json"))}
pathlib.Path("src/plates.json").write_text(json.dumps(data, separators=(",", ":")) + "\n")
print(len(data), "plates described in src/plates.json")
PY
