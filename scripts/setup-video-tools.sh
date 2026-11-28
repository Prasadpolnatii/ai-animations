#!/usr/bin/env bash
# Installs the command-line tools used by the video skills in .claude/skills/.
#
#   FFmpeg + jq          system packages (apt or Homebrew), used by ffmpeg-skill, shorts, hyperframes
#   Whisper              openai-whisper: `whisper clip.mp4 --model base --word_timestamps True`
#   yt-dlp               `yt-dlp <url>`
#   faster-whisper, mediapipe, opencv, torch   Python deps of the `shorts` skill
#   shorts Remotion app  npm deps for .claude/skills/shorts/remotion
#   Remotion projects    `npm ci` in every top-level folder with a remotion.config.ts
#
# Python packages go into one virtualenv at ~/.shorts-skill (the path the `shorts` skill
# expects). `whisper` and `yt-dlp` are linked into ~/.local/bin. Safe to re-run.
#
# Usage: bash scripts/setup-video-tools.sh
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
VENV="${SHORTS_VENV:-$HOME/.shorts-skill}"
BIN="$HOME/.local/bin"

echo "== System packages"
missing=()
command -v ffmpeg >/dev/null || missing+=(ffmpeg)
command -v jq >/dev/null || missing+=(jq)
if [ ${#missing[@]} -eq 0 ]; then
  echo "ffmpeg and jq already installed"
elif command -v apt-get >/dev/null; then
  SUDO=""; [ "$(id -u)" -ne 0 ] && SUDO="sudo"
  $SUDO apt-get update -qq && $SUDO apt-get install -y -qq "${missing[@]}"
elif command -v brew >/dev/null; then
  brew install "${missing[@]}"
else
  echo "Please install: ${missing[*]}" >&2
  exit 1
fi

# The shorts skill uses mediapipe.solutions, which MediaPipe removed in 0.10.30. The older
# releases have no wheels for Python 3.13+, so prefer 3.12 / 3.11 when they are installed.
PY="${PYTHON:-$(command -v python3.12 || command -v python3.11 || command -v python3)}"
echo "== Python virtualenv at $VENV (using $PY)"
[ -x "$VENV/bin/python" ] || "$PY" -m venv "$VENV"
"$VENV/bin/pip" install --quiet --upgrade pip
if command -v nvidia-smi >/dev/null; then
  "$VENV/bin/pip" install --quiet torch
else
  # CPU-only wheel: about a quarter of the size of the default CUDA build.
  "$VENV/bin/pip" install --quiet torch --index-url https://download.pytorch.org/whl/cpu
fi
"$VENV/bin/pip" install --quiet -r "$ROOT/scripts/requirements-video.txt"

echo "== Linking CLIs into $BIN"
mkdir -p "$BIN"
ln -sf "$VENV/bin/whisper" "$BIN/whisper"
ln -sf "$VENV/bin/yt-dlp" "$BIN/yt-dlp"
case ":$PATH:" in *":$BIN:"*) ;; *) echo "Note: add $BIN to your PATH" ;; esac

echo "== shorts skill: Remotion dependencies"
(cd "$ROOT/.claude/skills/shorts/remotion" && npm install --no-fund --no-audit --loglevel=error)

echo "== Remotion projects in this repo"
for cfg in "$ROOT"/*/remotion.config.ts; do
  [ -e "$cfg" ] || continue
  dir="$(dirname "$cfg")"
  echo "-- $(basename "$dir")"
  (cd "$dir" && npm ci --no-fund --no-audit --loglevel=error)
done

echo "== Check"
"$VENV/bin/python" -c "import whisper, faster_whisper, mediapipe, cv2, torch; print('python deps OK')"
"$BIN/yt-dlp" --version
ffmpeg -version | head -1
echo "Done."
