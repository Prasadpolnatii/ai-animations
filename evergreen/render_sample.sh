#!/bin/bash
# render_sample.sh OUTDIR [music.wav]  -> OUTDIR/evergreen_sample.mp4
# Renders in 90-frame chunks, JOBS at a time. Finished chunks are kept, so an interrupted render resumes where it stopped.
set -e -o pipefail; D="$(cd "$(dirname "$0")" && pwd)"; mkdir -p "${1:?output directory}"; O="$(cd "$1" && pwd)"; export D O TITLE="$D/assets/title.gray"
chunk(){ f="$O/$(printf '%s_%04d' $1 $2)"; [ -f "$f.mp4" ] && return 0; FROM=$2 TO=$(($2+90)) "$D/render_shot.sh" $1 "$f.part.mp4" 2>"$f.log" && mv "$f.part.mp4" "$f.mp4" && echo "$(date +%T) $1 $2"; }; export -f chunk
for s in E:180 A:240 F:360 D:240 B:180 C:180; do for ((i=0;i<${s#*:};i+=90)); do echo "${s%:*} $i"; done; done | xargs -P ${JOBS:-2} -L 1 bash -c 'chunk $0 $1'
"$D/finish.sh" "$O" "$2"
