#!/usr/bin/env bash
# Cuts the music to picture, puts every effect on its beat (times from src/time.js) and joins it to the video.
#   scripts/mix.sh [video=out/video.mp4] [output=infyseadrill-pocket.mp4]
set -euo pipefail
cd "$(dirname "$0")/.."
VIDEO=${1:-out/video.mp4}; OUT=${2:-infyseadrill-pocket.mp4}; END=25.5
# name:start ms:level (1 = peak at -3 dB):pitch[:from s:length s]
CUES=(
  swoosh:20:0.45:1.1 thunk:400:0.5:1.3 tap:740:0.35:0.8 swoosh:1150:0.5:0.85 tap:1500:0.3:0.9 tap:1850:0.35:0.75
  tap:3000:1.0:1 chime:3010:0.22:1.4 data:3120:0.35:1.2:0.1:0.9 flood:3850:1.0:1 wave:4150:0.6:0.9
  thunk:4500:0.9:0.7 wave:4480:0.5:1.1 thunk:5000:1.0:0.6 clang:5000:0.28:0.8 thunk:5250:0.5:1 thunk:5500:0.9:0.75 thunk:5670:0.7:0.9 thunk:5830:0.7:1.05 clang:5830:0.2:1.3
  thunk:6000:0.8:0.8 thunk:6200:0.6:1.1 thunk:6500:0.8:0.85 clang:6620:0.32:1.1 whale:6500:0.6:1.1 breach:6980:0.5:1.1 breach:7830:0.65:0.9
  swoosh:6940:0.35:1.2 swoosh:7190:0.35:1.3 swoosh:7440:0.35:1.4 swoosh:7690:0.35:1.5 data:7100:0.4:1:0.1:2.0
  tap:8100:0.5:0.7 chime:8110:0.15:1.7 tap:9250:1.0:0.85 thunk:9260:0.7:0.9 swoosh:9400:0.55:0.8 plunge:9860:1.0:1
  whale:10800:0.8:0.85 swoosh:11470:0.4:0.7 swoosh:11980:0.4:0.75 swoosh:12650:0.4:0.8 thunk:13000:1.0:0.5 clang:13010:0.3:0.6
  bore:12950:1.0:1 drill:13000:0.6:0.9 swoosh:13750:0.3:0.8 swoosh:14950:0.3:0.9 swoosh:15900:0.35:1
  burst:17000:1.0:1 breach:17000:0.4:0.6 gather:17150:0.55:0.9 notify:19500:0.85:1
  tap:20720:0.5:1 swoosh:20760:0.5:0.9 gather:20900:0.55:1.35 thunk:22530:0.6:1.1 wave:22500:0.7:1
  thunk:22620:0.8:0.8 thunk:22700:0.8:0.87 thunk:22780:0.8:0.94 thunk:22860:0.85:1.01 thunk:22940:0.9:1.08 clang:23000:0.4:0.9 thunk:23000:1.0:0.6 chime:23010:0.6:1 chime:23500:0.3:1.5 burst:23020:0.22:1.3
)
declare -A PEAK; for f in audio/*.mp3; do n=$(basename "$f" .mp3); PEAK[$n]=$(ffmpeg -hide_banner -i "$f" -af volumedetect -f null - 2>&1 | sed -n 's/.*max_volume: \(.*\) dB/\1/p'); done
in=(-i "$VIDEO" -i audio/music.mp3)
# The song runs at 120 bpm, so whole bars can move. Its big drop (8 s) lands on the plunge at 10 s; its last chord lands on the star at 23 s.
fc="[1:a]aresample=48000,asplit=4[u][v][w][r];[u]atrim=0:2,asetpts=PTS-STARTPTS[u1];[v]atrim=0:15,asetpts=PTS-STARTPTS[v1];[w]atrim=17:26,asetpts=PTS-STARTPTS[w1];[u1][v1][w1]concat=n=3:v=0:a=1,"
fc+="volume='if(lt(t,9.6),2.3,if(lt(t,10),2.3-(t-9.6)*3.75,if(lt(t,16.72),0.8,if(lt(t,17),0.8*(17-t)/0.28,if(lt(t,19.4),0.42+0.05*(t-17),if(lt(t,21),0.54+0.2*(t-19.4),0.95))))))':eval=frame[m];"
# let the last chord ring on under the logo
fc+="[r]atrim=23.15:24.0,asetpts=PTS-STARTPTS,afade=t=in:d=0.15,afade=t=out:st=0.45:d=0.4,apad=pad_dur=3,highpass=f=140,lowpass=f=5200,aecho=0.9:0.9:97|211|347|523|741|1013|1327:0.6|0.5|0.42|0.34|0.26|0.18|0.12,volume=0.8,adelay=23350:all=1[ring];"
lab="[m][ring]"; i=2
for c in "${CUES[@]}"; do
  IFS=: read -r n ms v p from len <<< "$c"; in+=(-i "audio/$n.mp3"); cut=""; g=$(awk "BEGIN{print $v*10^((-3-(${PEAK[$n]}))/20)}")
  [[ -n "${len:-}" ]] && cut="atrim=$from:$(awk "BEGIN{print $from+$len}"),asetpts=PTS-STARTPTS,afade=t=in:d=0.08,afade=t=out:st=$(awk "BEGIN{print $len-0.3}"):d=0.3,"
  fc+="[$i:a]${cut}aresample=48000,asetrate=48000*$p,aresample=48000,aformat=channel_layouts=stereo,volume=$g,adelay=$ms:all=1[a$i];"; lab+="[a$i]"; i=$((i + 1))
done
ffmpeg -v error -y "${in[@]}" -filter_complex "$fc${lab}amix=inputs=$i:normalize=0,apad,atrim=0:$END,afade=t=out:st=$(awk "BEGIN{print $END-0.7}"):d=0.7,alimiter=limit=0.78:attack=2:release=60:level=0[a]" \
  -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 256k -movflags +faststart "$OUT"
