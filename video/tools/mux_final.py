"""The only way to make a final reel MP4: audit the audio, then mux. No pass, no MP4.

1. runs tools/audio_audit.py on STEMDIR (voice/music/sfx stems, master.wav, cues.json) and stops on any failure;
2. encodes the silent video render with the channel settings (x264 slow, CRF 24, 9 Mb/s cap) + AAC 192k, faststart;
3. re-measures loudness and true peak on the MP4's own audio. AAC can add 1-2 dB of inter-sample overs (bright
   transients such as fireworks): if only the true peak fails, it re-masters the WAV lower by the measured overshoot
   and re-encodes (up to 3 attempts); any other failure deletes the file.

Usage: /home/user/tools/tts-venv/bin/python tools/mux_final.py VIDEO_MUTED.mp4 STEMDIR renders/<reel>.mp4
"""
import json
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
    tp_wav = -2.0
    for attempt in range(1, 4):
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", video, "-i", os.path.join(stems, "master.wav"),
                        "-map", "0:v:0", "-map", "1:a:0", "-c:v", "libx264", "-preset", "slow", "-crf", "24", "-maxrate", "9M",
                        "-bufsize", "18M", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
                        "-shortest", "-movflags", "+faststart", tmp], check=True)
        report = os.path.join(stems, "audit_mp4.json")
        if subprocess.run(audit + ["--master", tmp, "--report", report]).returncode == 0:
            break
        os.remove(tmp)
        r = json.load(open(report))
        only_tp = not (r["masking"] or r["bleed"] or r["drops"]) and all(i["type"] == "true peak" for i in r["loudness"])
        if not only_tp or attempt == 3:
            print("\nmux_final: the encoded MP4 failed the audit. No MP4 written.", file=sys.stderr)
            return 1
        # AAC added inter-sample overs: re-master lower by the measured overshoot (+0.3 dB) and try again
        over = r["master"]["true_peak_dbtp"] - (-1.0) + 0.3
        tp_wav -= over
        print(f"\nmux_final: MP4 true peak {r['master']['true_peak_dbtp']} dBTP; re-mastering the WAV to {tp_wav:.2f} dBTP (attempt {attempt + 1})")
        subprocess.run([PY, os.path.join(HERE, "mix_stems.py"), stems, "--master-only", "--tp-wav", f"{tp_wav:.2f}"], check=True)
        if subprocess.run(audit).returncode != 0:
            print("\nmux_final: the re-mastered WAV failed the audit. No MP4 written.", file=sys.stderr)
            return 1
    os.replace(tmp, out)
    print(f"\nmux_final: {out} written (audio audit passed on the MP4)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
