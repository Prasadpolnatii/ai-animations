#!/usr/bin/env bash
# earshot (Leonxlnx/earshot, MIT): sound effects + "ears" for Claude Code (timeline / sync / loudness checks).
# Same pinned commit and layout as the earlier branches' scripts/setup-video-tools.sh. Safe to re-run.
#   bash video/tools/setup-earshot.sh      then: earshot timeline video/renders/<reel>.mp4 --detail high
set -euo pipefail
EV="$HOME/earshot/.venv"
EARSHOT_REF="7a7f7c5c70d4a763a1eca4b3666af7c77e313f97"
[ -x "$EV/bin/python" ] || python3 -m venv "$EV"
"$EV/bin/pip" install --quiet --upgrade pip
"$EV/bin/pip" install --quiet torch --index-url https://download.pytorch.org/whl/cpu
"$EV/bin/pip" install --quiet "earshot[listen,mcp] @ git+https://github.com/Leonxlnx/earshot@$EARSHOT_REF" "matplotlib>=3.8" "pillow>=10"
EARSHOT_THREADS=3 "$EV/bin/earshot" doctor --fetch > /dev/null   # the two listening models (~1.1 GB) into ~/.cache/earshot
mkdir -p "$HOME/.local/bin" && ln -sf "$EV/bin/earshot" "$HOME/.local/bin/earshot"
echo "earshot ready: $("$EV/bin/earshot" --version)"
