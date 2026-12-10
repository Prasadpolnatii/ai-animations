"""Final assembly of the master (run after tools/encode_master.sh has encoded the four sections):
  stitch the section masters with -c:v copy, mux the single-pass film mix (AAC 320k, encoded once for the 1080p
  master and stream-copied into the 4K master), then verify: ffprobe, EBU R128 loudness/true peak, A/V sync at
  each section join and near the end, and bit-exact frame checksums either side of every picture join.
  Writes out/v2/written_by_the_enemy_FINAL_{1080p,4K}.mp4 and out/v2/FINAL_VERIFICATION.json."""
import json
import os
import subprocess
import sys

import numpy as np
import soundfile as sf

V2 = "/home/user/ai-animations/video/out/v2"
FIN = f"{V2}/final"
SECS = ["s0_opening", "s1_ch02-05", "s2_ch06-09", "s3_ch10-outro"]
MIX = f"{V2}/film_audio_sfxv2/proof_mix.wav"
FILM = json.load(open("/home/user/ai-animations/video/src/v2/cuts/film.json"))
OUT_HD = f"{V2}/written_by_the_enemy_FINAL_1080p.mp4"
OUT_UHD = f"{V2}/written_by_the_enemy_FINAL_4K.mp4"
SR = 48000
log = []


def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        sys.exit(f"FAILED: {' '.join(cmd)}\n{r.stderr[-2000:]}")
    return r.stdout + r.stderr


def probe(path):
    j = json.loads(run(["ffprobe", "-v", "error", "-count_packets", "-show_entries",
                        "format=duration,bit_rate,size:stream=index,codec_name,profile,width,height,pix_fmt,r_frame_rate,nb_read_packets,color_range,color_space,color_primaries,color_transfer,sample_rate,channels,bit_rate",
                        "-of", "json", path]))
    return j


# 1. stitch video (-c copy) per resolution, then mux: AAC encoded once (1080p), copied into the 4K master
for res, out in (("1080", OUT_HD), ("4k", OUT_UHD)):
    lst = f"{FIN}/concat_{res}.txt"
    open(lst, "w").write("".join(f"file '{FIN}/{s}_{res}.mp4'\n" for s in SECS))
    # stitch (-c:v copy) and mux in one pass, no intermediate file
    if res == "1080":
        run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-i", MIX, "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy",
             "-c:a", "aac", "-b:a", "320k", "-ar", "48000", "-ac", "2", "-movflags", "+faststart", out])
    else:
        run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-i", OUT_HD, "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy",
             "-c:a", "copy", "-movflags", "+faststart", out])

# 2. verification
rep = {"frames_expected": FILM["frames"], "duration_expected_s": FILM["duration"]}
for name, path in (("1080p", OUT_HD), ("4K", OUT_UHD)):
    j = probe(path)
    v = next(s for s in j["streams"] if s["codec_name"] == "h264")
    a = next(s for s in j["streams"] if s["codec_name"] == "aac")
    lo = run(["ffmpeg", "-nostdin", "-hide_banner", "-i", path, "-map", "0:a", "-af", "ebur128=peak=true", "-f", "null", "-"])
    summ = lo[lo.rfind("Summary:"):]
    lufs = float(summ.split("I:")[1].split("LUFS")[0])
    tp = float(summ.split("Peak:")[1].split("dBFS")[0])
    rep[name] = {"file": os.path.basename(path), "size_bytes": int(j["format"]["size"]), "size_GB": round(int(j["format"]["size"]) / 1e9, 3),
                 "duration_s": round(float(j["format"]["duration"]), 3), "bitrate_Mbps": round(int(j["format"]["bit_rate"]) / 1e6, 2),
                 "video": {k: v.get(k) for k in ("codec_name", "profile", "width", "height", "pix_fmt", "r_frame_rate", "nb_read_packets", "color_range", "color_space", "color_primaries", "color_transfer")},
                 "audio": {k: a.get(k) for k in ("codec_name", "sample_rate", "channels", "bit_rate")},
                 "integrated_LUFS": lufs, "true_peak_dBTP": tp}

# 3. A/V sync: decoded AAC of the final 4K vs the film mix at each section join and near the end
ref = sf.SoundFile(MIX)
probes = [s["at"] for s in FILM["sections"][1:]] + [FILM["duration"] - 15.0]
sync = []
for t in probes:
    tmp = f"{FIN}/sync_probe.wav"
    run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-ss", f"{t - 3:.4f}", "-t", "6", "-i", OUT_UHD, "-map", "0:a", "-ac", "1", "-ar", "48000", tmp])
    a, _ = sf.read(tmp, dtype="float32")
    ref.seek(int((t - 3) * SR))
    b = ref.read(len(a), dtype="float32").mean(1)
    n = len(a)
    c = np.fft.irfft(np.fft.rfft(a, 2 * n) * np.conj(np.fft.rfft(b, 2 * n)))
    lag = int(np.argmax(np.concatenate([c[-4800:], c[:4801]]))) - 4800
    sync.append({"at_s": round(t, 3), "lag_samples": lag, "lag_ms": round(lag / 48, 2)})
    os.remove(tmp)
rep["av_sync_probes"] = sync

# 4. picture joins: the frames either side of each join in the 4K master vs the same frames in the section masters
joins = []
acc = 0
for i, s in enumerate(SECS[:-1]):
    acc += FILM["sections"][i]["frames"]
    for fi, src, sf_ in ((acc - 1, f"{FIN}/{s}_4k.mp4", FILM["sections"][i]["frames"] - 1), (acc, f"{FIN}/{SECS[i + 1]}_4k.mp4", 0)):
        # bit-exact check: md5 of the decoded frame in the stitched master vs the same frame in its section master
        def md5(path, f):
            a = max(0, f - 30)
            o = run(["ffmpeg", "-nostdin", "-v", "error", "-ss", f"{a / 30:.5f}", "-t", "1.6", "-i", path, "-an",
                     "-vf", f"trim=start_frame={f - a}:end_frame={f - a + 1}", "-f", "framemd5", "-"])
            return [l.split(",")[-1].strip() for l in o.splitlines() if l and not l.startswith("#")][0]
        m1, m2 = md5(OUT_UHD, fi), md5(src, sf_)
        ps = "bit-identical" if m1 == m2 else f"DIFFERENT {m1} vs {m2}"
        joins.append({"film_frame": fi, "section_file": os.path.basename(src), "section_frame": sf_, "check": ps})
rep["picture_joins"] = joins
json.dump(rep, open(f"{V2}/FINAL_VERIFICATION.json", "w"), indent=1)
print(json.dumps(rep, indent=1))
