#!/bin/bash
# Everything a finished film has to pass: size, frames, colour, freezes, black moments, loudness.
#   bash checks/film.sh out/faithful-witness-2160x3840.mp4
f="$1"
ffprobe -v error -select_streams v:0 -count_packets -show_entries stream=codec_name,width,height,r_frame_rate,pix_fmt,color_space,color_primaries,color_transfer,color_range,nb_read_packets -of csv=p=0 "$f"
ffprobe -v error -show_entries format=duration,size,bit_rate -of csv=p=0 "$f"
ffprobe -v error -select_streams a:0 -show_entries stream=codec_name,sample_rate,channels,duration -of csv=p=0 "$f"
(ffmpeg -hide_banner -nostats -i "$f" -vf "scale=270:-1,freezedetect=n=-55dB:d=0.25,blackdetect=d=0.08:pix_th=0.06" -an -f null - 2>&1 | grep -E "freeze_(start|dur)|black_start" | sed 's/.*\] *//' | tr '\n' ' '; echo "| freeze/black check done") &
(ffmpeg -hide_banner -nostats -i "$f" -vn -af ebur128=peak=true:framelog=quiet -f null - 2>&1 | grep -E "I:|LRA:|Peak:" | tr '\n' ' '; echo) &
wait
