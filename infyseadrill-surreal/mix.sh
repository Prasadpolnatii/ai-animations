#!/usr/bin/env bash
# Lays sound under out/video.mp4 -> infyseadrill-surreal.mp4
# Uses the ElevenLabs files in audio/ when all are present, otherwise the C++ stand-in score.
set -euo pipefail
cd "$(dirname "$0")"
# file : start ms : volume   (starts mirror the cues in src/core.hpp)
CUES=(music:0:0.8 data:0:0.35 whoosh:4600:0.8 drill:5600:0.6 splash:7200:1.0 vortex:8900:0.7 explosion:12000:1.0 chime:15000:0.8)
have=1; for c in "${CUES[@]}"; do [ -f "audio/${c%%:*}.mp3" ] || have=0; done
if [ $have = 1 ]; then
  in=(); fc=""; lab=""; i=1
  for c in "${CUES[@]}"; do IFS=: read -r n ms v <<< "$c"; in+=(-i "audio/$n.mp3"); fc+="[$i:a]aresample=48000,aformat=channel_layouts=stereo,adelay=$ms:all=1,volume=$v[a$i];"; lab+="[a$i]"; i=$((i + 1)); done
  ffmpeg -v error -y -i out/video.mp4 "${in[@]}" -filter_complex "$fc${lab}amix=inputs=$((i - 1)):normalize=0,apad,atrim=0:18,afade=t=out:st=17.4:d=0.6,alimiter=limit=0.9:level=0[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 256k -movflags +faststart infyseadrill-surreal.mp4
  echo "mixed with ElevenLabs audio"
else
  g++ -std=c++20 -O2 src/sound.cpp -o build/sound && ./build/sound audio/standin.wav
  ffmpeg -v error -y -i out/video.mp4 -i audio/standin.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -shortest -movflags +faststart infyseadrill-surreal.mp4
  echo "ElevenLabs files missing in audio/: used the C++ stand-in score"
fi
