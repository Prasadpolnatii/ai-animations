#!/usr/bin/env bash
# Lay the words over pieces that were drawn without them ("words": false in .github/render.json), and add the sound.
#
#   bash scripts/lay.sh 1080 RUN1_DIR RUN2_DIR ...     # DIR/NNNNN.mp4 (NNNNN: its first picture) -> out/smaller-giant-1080x1920.mp4
#
# Where two runs have drawn the same picture, the later folder wins. The words are drawn once (out/WIDTH/words,
# transparent pictures) and kept: delete the folder when a title has changed, or only those pictures; pieces with newer words are laid again. Pieces that are finished stay, so with
# PART=1 it can already work on those that are there while the others are still being drawn; the last call joins everything.
set -euo pipefail
cd "$(dirname "$0")/.."
width=$1; shift; out="out/$width"; total=$(python3 -c "import json; s=json.load(open('src/score.json')); print(round(s['duration']*s['fps']))")
w="$out/words"
if [ "$(ls "$w" 2>/dev/null | grep -c png || true)" != "$total" ]; then rm -rf out/bundle "$w" "$w.ok"; npx remotion bundle --out-dir=out/bundle --log=error > /dev/null
  # one browser draws all its letters with a single thread, however many pages are open: four browsers side by side are nearly four times as fast
  mkdir -p "$w"; export W="$w" SCALE=$((width / 1080)) LAST=$((total - 1)); seq 0 83 "$LAST" | xargs -P 4 -I{} bash -euc 'b=$(({} + 82)); [ $b -gt $LAST ] && b=$LAST; d="$W-part-{}"; rm -rf "$d"; npx remotion render out/bundle Words "$d" --sequence --image-format=png --frames="{}-$b" --scale="$SCALE" --concurrency=1 --log=error --muted; for f in "$d"/*.png; do n=${f##*-}; n=${n%.png}; mv "$f" "$W/element-$(printf %04d $((10#$n))).png"; done; rmdir "$d"'
fi
# now and then the browser fills the boxes of the letters instead of the letters: such pictures are found and drawn again (PY: a Python with numpy, pillow, scipy)
[ -f "$w.ok" ] || for try in 1 2 3 4 5; do bad=$("${PY:-python3}" checks/words.py "$w" --list); [ -z "$bad" ] && { touch "$w.ok"; break; }; echo "words, broken pictures: $bad"; for n in $bad; do rm -rf "$out/again"; npx remotion render out/bundle Words "$out/again" --sequence --image-format=png --frames="$n-$n" --scale=$((width / 1080)) --concurrency=1 --log=error --muted; mv "$out"/again/*.png "$w/$(ls "$w" | sed -n "$((n + 1))p")"; done; done
if [ "$width" -gt 1500 ]; then rate="-crf 16 -maxrate 66M -bufsize 99M"; else rate="-crf 19 -maxrate 13M -bufsize 26M"; fi
first=$(ls "$w" | sed -n 1p); pad=${first##*-}; pad=${pad%.png}; export rate pad=${#pad} out w; mkdir -p "$out/film"
PART="${PART:-0}" python3 - "$total" "$@" > "$out/segments.txt" <<'P'
import glob, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
total, owner, files = int(sys.argv[1]), {}, [f for d in sys.argv[2:] for f in sorted(glob.glob(d + "/[0-9]*.mp4"))]
count = lambda f: int(subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-count_packets", "-show_entries", "stream=nb_read_packets", "-of", "csv=p=0", f], capture_output=True, text=True).stdout.strip().strip(","))
with ThreadPoolExecutor(8) as pool: lengths = list(pool.map(count, files))
for f, n in zip(files, lengths):
    for i in range(n): owner[int(os.path.basename(f)[:5]) + i] = f
lost = [i for i in range(total) if i not in owner]
if lost and os.environ["PART"] != "1": sys.exit(f"{len(lost)} pictures are missing, the first is {lost[0]}")
a = 0
while a < total:
    if a not in owner: a += 1; continue
    b = a
    while b + 1 < total and owner.get(b + 1) == owner[a] and b - a < 79: b += 1
    print(a, b - a + 1, a - int(os.path.basename(owner[a])[:5]), os.path.realpath(owner[a])); a = b + 1
P
xargs -P 4 -L 1 bash -euc 'at=$0 n=$1 skip=$2 file=$3; name=$(printf %05d "$at"); mark="$n $skip $file $(stat -c %Y-%s "$file") words $(for i in $(seq "$at" $((at + n - 1))); do stat -c %Y "$w/element-$(printf "%0${pad}d" "$i").png"; done | sort -n | tail -1)"; if [ -f "$out/film/$name.mp4" ] && [ "$(cat "$out/film/$name.from" 2>/dev/null)" = "$mark" ]; then exit 0; fi; rm -f "$out/film/$name".*; ffmpeg -v error -y -i "$file" -framerate 30 -start_number "$at" -i "$w/element-%0${pad}d.png" -filter_complex "[0:v]trim=start_frame=$skip:end_frame=$((skip + n)),setpts=PTS-STARTPTS,scale=in_color_matrix=bt709:in_range=tv,format=gbrp[p];[1:v]format=gbrap[w];[p][w]overlay=format=gbrp:shortest=1,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[v]" -map "[v]" -frames:v "$n" -c:v libx264 -preset medium $rate -g 60 -threads 2 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv "$out/film/$name.mp4"; echo "$mark" > "$out/film/$name.from"' < "$out/segments.txt"
[ "${PART:-0}" = 1 ] && { echo "$(ls "$out"/film/*.mp4 | wc -l) pieces have their words"; exit 0; }
for f in "$out"/film/[0-9]*.mp4; do n=$(basename "$f" .mp4); grep -q "^$((10#$n)) " "$out/segments.txt" || rm -f "$out/film/$n".*; done        # leftovers of an earlier cut
bash scripts/join.sh "$width"
