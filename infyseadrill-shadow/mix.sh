#!/usr/bin/env bash
# Places the ElevenLabs music and effects on the beats from src/art.hpp and muxes them with out/video.mp4.
set -euo pipefail
cd "$(dirname "$0")"
# file:start ms:gain:pitch[:from s:length s]
CUES=(
  ignite:440:9:1  thunk:920:0.5:0.6
  swoosh:2830:0.7:1.05 thunk:3250:1.6:0.8 data:3400:20:1:0.1:1.9
  swoosh:4950:0.45:0.8 thunk:5480:0.7:0.95 thunk:5620:0.7:1.05 thunk:5760:0.7:1.15
  wave:5400:4.5:0.8 whale:5750:3:1 breach:6780:0.75:1 breach:8200:0.55:0.85 wave:7600:2:0.9
  swoosh:8350:0.45:0.85 thunk:8760:0.8:0.8 thunk:8880:0.8:0.85 thunk:9000:0.9:0.9 thunk:9120:0.9:0.95 thunk:9240:1:1
  clang:9330:0.8:0.8 clang:9830:0.35:1.2 drill:9950:2.6:0.95:0.35:1.6
  clang:11550:1.3:0.6 breach:11560:0.35:1.3 shimmer:11830:0.9:0.8 chime:13350:0.7:1
)
in=(-i out/video.mp4 -i audio/music.mp3)
fc="[1:a]aresample=48000,volume='if(lt(t,4),6,if(lt(t,9.5),6-(t-4)*0.8,1.35))':eval=frame[m];"; lab="[m]"; i=2
for c in "${CUES[@]}"; do
  IFS=: read -r n ms v p from len <<< "$c"; in+=(-i "audio/$n.mp3"); cut=""
  [[ -n "${len:-}" ]] && cut="atrim=$from:$(awk "BEGIN{print $from+$len}"),asetpts=PTS-STARTPTS,afade=t=in:d=0.1,afade=t=out:st=$(awk "BEGIN{print $len-0.3}"):d=0.3,"
  fc+="[$i:a]${cut}aresample=48000,asetrate=48000*$p,aresample=48000,aformat=channel_layouts=stereo,volume=$v,adelay=$ms:all=1[a$i];"; lab+="[a$i]"; i=$((i + 1))
done
ffmpeg -v error -y "${in[@]}" -filter_complex "$fc${lab}amix=inputs=$((i - 1)):normalize=0,apad,atrim=0:16,afade=t=out:st=15.2:d=0.8,alimiter=limit=0.78:level=0[a]" \
  -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 256k -movflags +faststart infyseadrill-shadow.mp4
