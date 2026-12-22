#!/usr/bin/env bash
# Builds, renders and mixes infyseadrill-elastic.mp4 (1080p60). Needs g++ and ffmpeg.
set -euo pipefail
cd "$(dirname "$0")"; mkdir -p build out
g++ -std=c++20 -O3 -march=native -ffast-math -pthread src/main.cpp -o build/render
W=${1:-1920} H=${2:-1080}
./build/render assets/glyphs.txt 0 741 1 "$W" "$H" | ffmpeg -v error -y -f rawvideo -pix_fmt rgb24 -s "${W}x${H}" -r 60 -i - \
  -vf scale=out_color_matrix=bt709:out_range=tv -c:v libx264 -preset slow -crf 14 -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 out/video.mp4
# file:start ms:gain:pitch[:from s:length s]. Starts include each clip's lead-in so its attack meets the beat in src/main.cpp (namespace at).
CUES=(
  # Infosys: strokes; the y squeezes it down to Infy; the circuit comes alive
  swoosh:0:0.55:1  boing:920:0.95:1
  stroke:770:3.5:1.15 pop:1200:0.10:0.8  stroke:1010:3.0:1.3 pop:1420:0.10:0.95  stroke:1200:3.5:1.5
  pop:1580:0.10:1.0 stroke:1380:3.2:1.4 pop:1740:0.10:1.1  stroke:1560:3.5:1.55 pop:1900:0.10:1.2  stroke:1720:3.2:1.7 pop:2080:0.14:1.35
  chime:2120:0.34:0.8
  swoosh:3190:0.75:1.05  thunk:3600:1.6:0.9 boing:3610:0.7:1.2
  data:3770:22:1:0.1:1.0  pop:3830:0.16:1.6 pop:3910:0.13:1.8 pop:3990:0.13:2.0 pop:4070:0.11:2.2  swoosh:4480:0.28:1.4
  # Sea: splash, swell, letters filling, fish
  pop:4870:0.28:1.25  drop:5240:1.1:1  splash:5270:0.75:1  wave:5450:3.4:1  wave:6050:2.6:0.85
  drop:5850:0.5:1.12 drop:6010:0.5:1.26 drop:6170:0.5:1.41  swoosh:5950:0.20:1.6  splash:6870:0.16:1.6
  # drill: deck, three pipes, derrick, drilling, strike
  thunk:6790:1.0:0.75 thunk:7050:0.7:0.85  thunk:7290:1.3:0.9 thunk:7430:1.3:1 thunk:7570:1.6:1.12
  stroke:7550:4:0.9 pop:8110:0.12:0.7  drill:8050:3.2:1:0.35:1.4
  thunk:9200:1.8:0.7 swoosh:9050:0.55:1.3 pop:9480:0.6:1.2  wave:9750:2.2:0.9
  boing:10300:0.45:1.5 chime:10300:0.85:1
)
in=(); fc=""; lab=""; i=0
for c in "${CUES[@]}"; do
  IFS=: read -r n ms v p from len <<< "$c"; in+=(-i "audio/$n.mp3")
  cut=""; [[ -n "${len:-}" ]] && cut="atrim=$from:$(awk "BEGIN{print $from+$len}"),asetpts=PTS-STARTPTS,afade=t=in:d=0.05,afade=t=out:st=$(awk "BEGIN{print $len-0.25}"):d=0.25,"
  fc+="[$i:a]${cut}aresample=48000,asetrate=48000*$p,aresample=48000,aformat=channel_layouts=stereo,volume=$v,adelay=$ms:all=1[a$i];"; lab+="[a$i]"; i=$((i + 1))
done
ffmpeg -v error -y "${in[@]}" -filter_complex "$fc${lab}amix=inputs=$i:normalize=0,apad,atrim=0:12.35,alimiter=limit=0.78:level=0[a]" -map "[a]" out/audio.wav
ffmpeg -v error -y -i out/video.mp4 -i out/audio.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -shortest -movflags +faststart infyseadrill-elastic.mp4
