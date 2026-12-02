"""Retime the Google Flow (Veo) clips to their shots' lengths at 30 fps, silent.

    python3 scripts/prep-flow.py <uploads dir>

Each clip is 7.85 s at 24 fps; each shot has a fixed length (src/timeline.ts SHOTS, from the
narration). The clip is slowed to fit (motion-interpolated to 30 fps, so slow motion stays smooth)
and its audio dropped. The shepherds clip is retimed in two parts so its burst of light lands on
"Then the sky blazed" (b04 mark "then" + 0.27 s): slow before the burst, normal speed after.
"""

import glob
import os
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor

UP = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public", "flow")
FPS = 30
MI = "minterpolate=fps=30:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1"
ENC = ["-an", "-c:v", "libx264", "-crf", "18", "-preset", "slow", "-pix_fmt", "yuv420p", "-movflags", "+faststart"]

# shot id: (source name, shot frames)
CLIPS = {
    "dusk": ("Man_walking_with_donkey", 209),
    "gifts": ("Gold_coins_and_incense_lamps", 278),
    "flight": ("Travelers_and_donkey_walking_desert", 281),
    "pyramids": ("Great_Pyramids_of_Giza_sunrise", 291),
    "herodium": ("Herodium_fortress_at_night", 295),
}
# Veo's mark ("Veo", bottom right, about x 1020-1060, y 1878-1898), painted out of these files
DELOGO = {"herodium": "delogo=x=1008:y=1866:w=66:h=44", "temple": "delogo=x=1008:y=1866:w=66:h=44"}
SHEPHERDS = ("Shepherds_sitting_by_campfire", 262)
SRC_LEN = 7.85
BURST_SRC = 3.05  # the light bursts here in the source clip
BURST_SHOT = 154 / FPS  # ... and here in the shot (blaze 1097 - shot start 943)


def src(name: str) -> str:
    return glob.glob(os.path.join(UP, f"*{name}*.mp4"))[0]


def uniform(shot: str, name: str, frames: int) -> None:
    dur = (frames + 6) / FPS
    rate = min(1.0, (SRC_LEN - 0.05) / dur)
    vf = f"setpts=PTS/{rate:.4f},{MI},trim=duration={dur:.3f},setpts=PTS-STARTPTS"
    if shot in DELOGO:  # paint Veo's corner mark out of the file too (the 1.07x crop already hides it)
        vf += f",{DELOGO[shot]}"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src(name), "-vf", vf, *ENC, os.path.join(OUT, f"{shot}.mp4")], check=True)
    print(f"{shot}: rate {rate:.3f}, {dur:.2f} s")


def shepherds() -> None:
    name, frames = SHEPHERDS
    dur = (frames + 6) / FPS
    slow = BURST_SRC / BURST_SHOT
    after = dur - BURST_SHOT
    fc = (
        f"[0:v]trim=0:{BURST_SRC},setpts=(PTS-STARTPTS)/{slow:.4f}[a];"
        f"[0:v]trim={BURST_SRC}:{BURST_SRC + after + 0.1:.3f},setpts=PTS-STARTPTS[b];"
        f"[a][b]concat=n=2:v=1,{MI},trim=duration={dur:.3f},setpts=PTS-STARTPTS[v]"
    )
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src(name), "-filter_complex", fc, "-map", "[v]", *ENC, os.path.join(OUT, "shepherds.mp4")], check=True)
    print(f"shepherds: {slow:.3f}x to the burst at {BURST_SHOT:.2f} s, then 1x; {dur:.2f} s")


# shot id: (source name, shot frames, speed): played at a set speed (the Temple at 0.85x, as the
# user asked), motion-interpolated to 30 fps; if it ends before the shot, its last frame holds
# (the clip's last second is still, and the shot dips to black there)
FIXED = {"temple": ("Travelers_approaching_limestone", 286, 0.85)}


def fixed_rate(shot: str, name: str, frames: int, rate: float) -> None:
    dur = (frames + 6) / FPS
    vf = f"setpts=PTS/{rate:.4f},{MI},tpad=stop_mode=clone:stop_duration=2,trim=duration={dur:.3f},setpts=PTS-STARTPTS"
    if shot in DELOGO:
        vf += f",{DELOGO[shot]}"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src(name), "-vf", vf, *ENC, os.path.join(OUT, f"{shot}.mp4")], check=True)
    print(f"{shot}: rate {rate:.3f} ({SRC_LEN / rate:.2f} s of motion), {dur:.2f} s")


with ThreadPoolExecutor(3) as ex:
    jobs = [ex.submit(uniform, k, *v) for k, v in CLIPS.items()] + [ex.submit(shepherds)] + [ex.submit(fixed_rate, k, *v) for k, v in FIXED.items()]
    for j in jobs:
        j.result()
