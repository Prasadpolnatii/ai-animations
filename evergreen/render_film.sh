#!/bin/bash
# render_film.sh OUTDIR MUSIC  -> OUTDIR/evergreen.mp4 (1080p, 2:58, picture and sound)
# All 22 shots go through one process in 48-frame chunks, so the world loads once. Finished chunks are kept:
# run the same command again to resume. MINUTES=110 stops cleanly between chunks; SHOTS="17 18" renders only those.
set -e -o pipefail; D="$(cd "$(dirname "$0")" && pwd)"; mkdir -p "${1:?output directory}"; O="$(cd "$1" && pwd)"
CUT=(0 270 448 630 815 1005 1125 1306 1558 1740 1933 2278 2381 2499 2639 2764 2916 3195 3358 3573 3758 4152 4272) # as in src/feature.h
for n in ${SHOTS:-$(seq 1 22)}; do n=$((10#$n)); L=$((CUT[n]-CUT[n-1])); f=0
  while ((f<L)); do e=$((f+48)); ((L-e<12)) && e=$L; printf '%02d %d %d %s/%02d_%04d.mp4\n' $n $f $e "$O" $n $f; f=$e; done; done > "$O/jobs.txt"
nice -n 10 "$D/build/evergreen" --jobs "$O/jobs.txt" --size 1920 1080 --spp ${SPP:-4} --title "$D/assets/title.gray" ${MINUTES:+--minutes $MINUTES}
while read -r _ _ _ f; do [ -f "$f" ] || { echo "not finished yet: run this again to continue"; exit 0; }; done < "$O/jobs.txt"
[ -n "$SHOTS" ] || "$D/finish_film.sh" "$O" "$2"
