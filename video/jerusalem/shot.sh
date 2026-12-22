#!/bin/bash
# shot.sh NAME W H SPP args... : trace one still to PNG (work folder in $O)
n=$1; w=$2; h=$3; s=$4; shift 4; cd $O && ./trace . $n.ppm $w $h $s "$@" 2>&1 | grep -E "eye|traced" ; ffmpeg -v error -y -i $n.ppm $n.png && rm $n.ppm
