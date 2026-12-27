#!/bin/bash
# fetch the real satellite, elevation, cloud and border data and prepare it for globe.cpp (run in an empty folder; about 2 minutes)
set -e; E=$(cd "$(dirname "$0")" && pwd); mkdir -p tiles data raw
python3 $E/tiles.py list > l.txt; xargs -a l.txt -P 24 -n 2 sh -c 'curl -sfL --retry 5 --retry-all-errors -m 60 -o "$1.p" "$0" && mv "$1.p" "$1"'
[ "$(ls tiles/*.jpg | wc -l)" = "$(wc -l < l.txt)" ] || { echo "tiles missing"; exit 1; }
python3 $E/tiles.py join; python3 $E/local.py; python3 $E/prep.py; python3 $E/prep2.py
