#!/usr/bin/env bash
# Render a reel's clean audio stems, write its cue sheet, mix (sidechain ducking) and master, then audit.
# Usage (from video/): tools/render_stems.sh <CompositionId> <src/reel/Reel.tsx> <STEMDIR> [mix_stems.py options]
# The composition must accept a `stems` prop (voice | music | sfxbed | sfxhit; see src/lib/sfxMix.ts) and its file
# must export AUDIO_CUES. Renders run one after another (never in parallel).
set -euo pipefail
COMP=$1; FILE=$2; DIR=$3; shift 3
PY=/home/user/tools/tts-venv/bin/python
CHROME=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell
mkdir -p "$DIR"
rm -f "$DIR"/voice_raw.wav "$DIR"/music_raw.wav "$DIR"/sfx_bed_raw.wav
for stem in voice music sfxbed sfxhit; do
  out=$stem; [ $stem = sfxbed ] && out=sfx_bed; [ $stem = sfxhit ] && out=sfx_hit
  echo "== stem $stem"
  npx remotion render "$COMP" "$DIR/$out.wav" --codec=wav --props="{\"stems\":\"$stem\"}" --browser-executable=$CHROME --log=error
done
node tools/cuesheet.mjs "$FILE" "$DIR/cues.json"
$PY tools/mix_stems.py "$DIR" "$@"
$PY tools/audio_audit.py "$DIR"
