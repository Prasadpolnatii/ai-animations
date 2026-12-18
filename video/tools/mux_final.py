"""The only way to make a final reel MP4: audit the audio, then mux. No pass, no MP4.

1. runs tools/audio_audit.py on STEMDIR (voice/music/sfx stems, master.wav, cues.json) and stops on any failure;
2. encodes the silent video render with the channel settings (x264 slow, CRF 24, 9 Mb/s cap) + AAC 192k, faststart;
3. re-measures loudness and true peak on the MP4's own audio (AAC can add overs) and deletes the file if it fails.

Usage: /home/user/tools/tts-venv/bin/python tools/mux_final.py VIDEO_MUTED.mp4 STEMDIR renders/<reel>.mp4
"""
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
PY = sys.executable


def main():
    if len(sys.argv) != 4:
        print(__doc__)
        return 2
    video, stems, out = sys.argv[1:]
    audit = [PY, os.path.join(HERE, "audio_audit.py"), stems]
    if subprocess.run(audit).returncode != 0:
        print(f"\nmux_final: audio audit FAILED; fix the mix (see {stems}/audit.json). No MP4 written.", file=sys.stderr)
        return 1
    tmp = out + ".part.mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", video, "-i", os.path.join(stems, "master.wav"),
                    "-map", "0:v:0", "-map", "1:a:0", "-c:v", "libx264", "-preset", "slow", "-crf", "24", "-maxrate", "9M",
                    "-bufsize", "18M", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
                    "-shortest", "-movflags", "+faststart", tmp], check=True)
    check = subprocess.run(audit + ["--master", tmp, "--report", os.path.join(stems, "audit_mp4.json")])
    if check.returncode != 0:
        os.remove(tmp)
        print("\nmux_final: the encoded MP4 failed the audit (AAC overs?). Lower the limiter ceiling and re-master.", file=sys.stderr)
        return 1
    os.replace(tmp, out)
    print(f"\nmux_final: {out} written (audio audit passed on the MP4)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
