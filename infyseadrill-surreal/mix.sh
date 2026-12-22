#!/usr/bin/env bash
# Lays sound under out/video.mp4 -> infyseadrill-surreal.mp4
# Uses the ElevenLabs files in audio/ when all are present, otherwise the C++ stand-in score.
set -euo pipefail
cd "$(dirname "$0")"
# file:start ms:gain. Starts include each clip's own lead-in, so its hit lands on the cue in src/core.hpp.
CUES=(data:0:2.6 whoosh:4800:0.55 drill:5600:2.0 splash:7200:1.0 vortex:8300:1.7 riser:9000:1.2 explosion:11770:1.9 chime:14970:1.7)
have=1; for n in music "${CUES[@]%%:*}"; do [ -f "audio/$n.mp3" ] || have=0; done
AUDIO=out/audio.wav
if [ $have = 1 ]; then
  # Music is cut in two so its hits (7.32 s and 12.74 s in the file) meet the impact (7.2) and the star landing (15.0).
  in=(-i audio/music.mp3)
  fc="[0:a]aresample=48000,aformat=channel_layouts=stereo,asplit[m][n];"
  fc+="[m]atrim=0.12:12.17,asetpts=PTS-STARTPTS,afade=t=out:st=11.95:d=0.1,volume=0.62[m1];"
  fc+="[n]atrim=9.69:19,asetpts=PTS-STARTPTS,afade=t=in:d=0.1,adelay=11950:all=1,volume=0.72[m2];"
  lab="[m1][m2]"; i=1
  for c in "${CUES[@]}"; do
    IFS=: read -r n ms v <<< "$c"; in+=(-i "audio/$n.mp3")
    fc+="[$i:a]aresample=48000,aformat=channel_layouts=stereo,volume=$v,adelay=$ms:all=1[a$i];"; lab+="[a$i]"; i=$((i + 1))
  done
  ffmpeg -v error -y "${in[@]}" -filter_complex "$fc${lab}amix=inputs=$((i + 1)):normalize=0,apad,atrim=0:18,afade=t=out:st=17.3:d=0.7,alimiter=limit=0.89:level=0[a]" -map "[a]" "$AUDIO"
  echo "ElevenLabs mix"
else
  mkdir -p build; g++ -std=c++20 -O2 src/sound.cpp -o build/sound && ./build/sound "$AUDIO"
  echo "ElevenLabs files missing in audio/: C++ stand-in score"
fi
[ "${1:-}" = audio ] || ffmpeg -v error -y -i out/video.mp4 -i "$AUDIO" -map 0:v -map 1:a -c:v libx264 -preset medium -crf 23 -maxrate 24M -bufsize 48M -pix_fmt yuv420p -c:a aac -b:a 256k -shortest -movflags +faststart infyseadrill-surreal.mp4
