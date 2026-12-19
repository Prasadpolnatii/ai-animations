#!/usr/bin/env bash
# Download the Sentinel-2 cloudless tiles the satellite shots need (CC BY 4.0, EOX).
set -euo pipefail
cd "$(dirname "$0")/.."
npx esbuild scripts/fetch_sat.tsx --bundle --platform=node --format=esm --packages=external --log-level=error --outfile=out/fetch_sat.mjs
node out/fetch_sat.mjs > out/sat_missing.txt 2> out/sat_fetch.log
echo "missing: $(wc -l < out/sat_missing.txt) tiles"
while read -r url file; do
  mkdir -p "$(dirname "$file")"
  printf '%s %s\n' "$url" "$file"
done < out/sat_missing.txt | xargs -r -P 6 -n 2 sh -c 'curl -sfL --retry 3 -A "documentary-render/1.0" -o "$1.part" "$0" && mv "$1.part" "$1" || echo "FAIL $0"'
echo "done: $(find public/sat -name '*.jpg' | wc -l) tiles in public/sat"
