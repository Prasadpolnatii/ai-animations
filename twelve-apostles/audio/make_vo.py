"""Narration for "Where the 12 Apostles Went": Kokoro-82M (Apache-2.0) via `hyperframes tts`,
voice am_michael (chosen by listening with earshot). Free to use commercially.

    python3 -m venv ~/.tts-venv && ~/.tts-venv/bin/pip install kokoro-onnx soundfile
    python3 audio/make_vo.py            # writes public/audio/vo/*.wav and src/narration.json

Each line must fit its beat's window (seconds below; they mirror src/timeline.ts). A line that is
too long is spoken a little faster (up to 1.15x); if it still does not fit, the script stops so
the words can be shortened instead of rushed.
"""

import json
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, "public", "audio", "vo")
VOICE = "am_michael"
SPEEDS = (1.0, 1.05, 1.1, 1.15)
PY = os.environ.get("HYPERFRAMES_PYTHON", os.path.expanduser("~/.tts-venv/bin/python"))

# (id, beat index or None, max seconds, text). Beat windows: regular beats 108 frames, the
# commission/Thomas/finale 120; each line starts just after its beat begins.
LINES = [
    ("intro", None, 3.1, "Twelve ordinary men. One room. Three continents."),
    ("b00", 0, 3.95, "Jesus told them: go into all the world. So where did they go?"),
    ("b01", 1, 3.45, "James died first: Jerusalem, AD 44."),
    ("b02", 2, 3.45, "Peter reached Rome, says tradition."),
    ("b03", 3, 3.45, "Andrew: the Black Sea, then Greece."),
    ("b04", 4, 3.45, "John: exiled to Patmos, died old."),
    ("b05", 5, 3.45, "Philip: Hierapolis, where his tomb may lie."),
    ("b06", 6, 3.45, "Bartholomew founded Armenia's church, they say."),
    ("b07", 7, 3.45, "Thaddeus went to Edessa, then Armenia."),
    ("b08", 8, 3.45, "Simon, a late tradition says: Persia."),
    ("b09", 9, 3.45, "Matthias, who replaced Judas: Georgia."),
    ("b10", 10, 3.8, "Thomas, tradition says, reached India in AD 52."),
    ("b11", 11, 3.45, "Matthew, some say, reached Ethiopia."),
    ("b12", 12, 3.45, "James, son of Alphaeus? We barely know."),
    ("b13", 13, 3.8, "Twelve roads. Three continents. One lifetime."),
    ("outro", None, 6.6, "From twelve ordinary men, to two point three billion Christians today. Which journey surprised you?"),
]


def tts(text: str, path: str, speed: float) -> float:
    env = {**os.environ, "HYPERFRAMES_PYTHON": PY}
    r = subprocess.run(
        ["npx", "-y", "hyperframes", "tts", text, "-v", VOICE, "-s", str(speed), "-o", path, "--json"],
        capture_output=True, text=True, env=env, check=True,
    )
    res = json.loads(r.stdout.strip().splitlines()[-1])
    if not res.get("ok"):
        raise SystemExit(f"tts failed: {res}")
    return float(res["durationSeconds"])


def main() -> None:
    os.makedirs(OUT, exist_ok=True)
    meta = {}
    for lid, beat, limit, text in LINES:
        path = os.path.join(OUT, f"{lid}.wav")
        for speed in SPEEDS:
            dur = tts(text, path, speed)
            if dur <= limit:
                break
        else:
            raise SystemExit(f"{lid}: {dur:.2f}s at {speed}x is over its {limit}s window; shorten the line")
        meta[lid] = {"beat": beat, "seconds": round(dur, 3), "speed": speed, "text": text}
        print(f"{lid:6s} {dur:5.2f}s / {limit:.2f}s at {speed}x  {text}")
    with open(os.path.join(ROOT, "src", "narration.json"), "w") as f:
        json.dump(meta, f, indent=1, ensure_ascii=False)
        f.write("\n")


if __name__ == "__main__":
    sys.exit(main())
