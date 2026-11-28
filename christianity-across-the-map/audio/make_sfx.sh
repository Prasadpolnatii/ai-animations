#!/usr/bin/env bash
# Sound-effect kit for "How Christianity Moved Across the Map", made with earshot
# (https://github.com/Leonxlnx/earshot, MIT). Every sound is rendered from earshot's catalogue:
# designs learned from public-domain recordings. The output is yours to use, with no
# attribution required. Same words + same seed = the same file, so this script reproduces the kit.
#
#   bash scripts/setup-video-tools.sh          # installs earshot into ~/earshot/.venv
#   bash christianity-across-the-map/audio/make_sfx.sh
#
# Choices were made by listening with earshot (rank + realness); see the README.
set -euo pipefail
cd "$(dirname "$0")/../public/audio"
E="${EARSHOT:-$HOME/earshot/.venv/bin/earshot}"
export EARSHOT_THREADS="${EARSHOT_THREADS:-3}"
mkdir -p sfx && cd sfx
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

# Camera flights: four takes of a deep, soft swell of air (whoosh/deep), rotated so no two
# flights in a row sound alike. Take 3 of this seed read as synthesized, so it is skipped.
"$E" make "a deep low whoosh, a large swell of air" --sound whoosh/deep --n 5 --seed 11 -o "$tmp/flight.wav"
for i in 1 2 4 5; do cp "$tmp/flight_$i.wav" "flight-$i.wav"; done
mv flight-4.wav flight-3.wav; mv flight-5.wav flight-4.wav

# Turning points: a big open bass drum booming (kick/deep, real recorded strokes) as the
# sub-boom, three takes.
"$E" make "a big open bass drum booming" --sound kick/deep --n 3 --seed 5 -o "$tmp/boom.wav"
for i in 1 2 3; do cp "$tmp/boom_$i.wav" "boom-$i.wav"; done

# Warm chime for turning points: a rolled felt-piano chord in the score's key, major where
# the score is in D major (AD 33, 380, 1900, finale) and minor where it is in D minor (637, 1492).
"$E" make "a warm soft bloom in D" --sound logo/bloom --pitch D4 --bright -0.4 --seed 3 -o bloom-major.wav
"$E" make "a warm soft bloom in D minor" --sound logo/bloom --pitch D4 --bright -0.4 --seed 3 -o bloom-minor.wav

# Finale: a breath of air growing into the 2.3 billion reveal, landing on a wide, dark hit.
"$E" make "a breath of air growing to an abrupt stop" --sound rise/breath --seed 3 -o rise.wav
"$E" make "a wide low impact, darker and softer" --sound boom/wide --bright -0.5 --size 0.4 --seed 3 -o finale-hit.wav

ls -1
