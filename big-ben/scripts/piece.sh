#!/usr/bin/env bash
# One piece of the finished film, straight from the Blender pictures: camera moves over the stills (shot 1 brings its own
# frames), the grade of scripts/grade.sh, and the words on top, compressed only once.
#
#   bash scripts/piece.sh 2160 120 180      # frames 120 to 180 -> out/2160/film/00120.mp4
#
# Pieces do not need each other, so they can be made on different computers and joined by scripts/join.sh.
set -euo pipefail
cd "$(dirname "$0")/.."
width=$1 a=$2 b=$3 out="out/$1" t="out/$1/work-$2"
hook=$(python3 -c "import json; s=json.load(open('src/score.json')); print(round(s['shots']['hook'][1]*s['fps']))")
scale=$(python3 -c "print($width/1080)")
if [ "$width" -gt 1500 ]; then rate="-crf 17 -maxrate 50M -bufsize 75M" grain=7; else rate="-crf 15 -maxrate 30M -bufsize 45M" grain=5; fi
mkdir -p "$out/film" "$out/log" "$out/public/plates"; rm -rf "$t"; mkdir -p "$t"

if [ ! -d "$out/bundle" ]; then
  # where things are in each picture depends a little on its size, so the edit reads the notes made with these pictures
  if ls "$out"/plates/*.json > /dev/null 2>&1; then
    python3 - "$out/plates" <<'PY'
import json, pathlib, sys
data = {p.stem: json.loads(p.read_text()) for p in sorted(pathlib.Path(sys.argv[1]).glob("*.json"))}
pathlib.Path("src/plates.json").write_text(json.dumps(data, separators=(",", ":")) + "\n")
PY
    ln -f "$out"/plates/*.png "$out"/plates/sky.jpg "$out/public/plates/"
  fi
  cp -r public/fonts "$out/public/"
  npx remotion bundle --public-dir="$out/public" --out-dir="$out/bundle" --log=error
fi
draw() { npx remotion render "$out/bundle" "$1" "$t/$1" --sequence --image-format=png --frames="$2-$3" --scale="$scale" --concurrency="${AT_ONCE:-3}" --timeout=400000 --log=error > "$out/log/$1-$a.log" 2>&1 || { tail -20 "$out/log/$1-$a.log"; exit 1; }; }
pattern() { local all=("$1"/element-*.png) pad; pad=${all[0]##*-}; pad=${pad%.png}; echo "$1/element-%0${#pad}d.png"; }

draw Words "$a" "$b"
if [ "$a" -lt "$hook" ]; then
  pictures=(-framerate 30 -start_number "$a" -i "$out/shot1/%04d.png")
else
  draw Pictures $((a - hook)) $((b - hook))
  pictures=(-framerate 30 -start_number $((a - hook)) -i "$(pattern "$t/Pictures")")
fi
s=$(python3 -c "print($width/540)")
# the same steps as in the first film (4:2:0 after the grade; Chrome's reading of that video was a hair bluer), so the colours match it
exact="flags=accurate_rnd+full_chroma_int+full_chroma_inp+bicubic"
ffmpeg -v error -y "${pictures[@]}" -framerate 30 -start_number "$a" -i "$(pattern "$t/Words")" -frames:v $((b - a + 1)) -filter_complex "
  [0:v]format=gbrp,split=3[base][x][y];
  [x]curves=all='0/0 0.62/0 0.85/0.55 1/1',gblur=sigma=$(python3 -c "print(7*$s)")[glow];
  [y]curves=all='0/0 0.45/0 1/0.9',gblur=sigma=$(python3 -c "print(38*$s)"),colorchannelmixer=rr=1.0:gg=0.80:bb=0.55[haze];
  [base][glow]blend=all_mode=screen:all_opacity=0.32[c];
  [c][haze]blend=all_mode=screen:all_opacity=0.40[d];
  [d]vignette=angle=0.40,eq=contrast=1.03:saturation=1.12,noise=alls=$grain:allf=t,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,
     scale=in_color_matrix=bt709:in_range=tv:out_range=pc:$exact,format=gbrp,colorchannelmixer=rr=1.003:bb=1.01[p];
  [1:v]format=gbrap[w];
  [p][w]overlay=format=gbrp:shortest=1,scale=out_color_matrix=bt709:out_range=tv:$exact,format=yuv420p[v]" \
  -map "[v]" -c:v libx264 -preset medium $rate -g 60 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv "$out/film/$(printf %05d "$a").mp4"
rm -rf "$t"
