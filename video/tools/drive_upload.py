"""Upload a large local file into an already-opened Google Drive resumable session, in chunks, resuming after
errors. usage: drive_upload.py SESSION_URL FILE [CONTENT_TYPE]"""
import os
import subprocess
import sys
import time

url, path = sys.argv[1], sys.argv[2]
ctype = sys.argv[3] if len(sys.argv) > 3 else "video/mp4"
size = os.path.getsize(path)
CH = 128 * 1024 * 1024  # multiple of 256 KiB


def put(start, end):
    """Send bytes [start, end] (inclusive). Returns (http_code, range_header_end or None)."""
    with open(path, "rb") as f:
        f.seek(start)
        data = f.read(end - start + 1)
    tmp = "/tmp/drive_upload_chunk.bin"
    open(tmp, "wb").write(data)
    r = subprocess.run(["curl", "-sS", "-X", "PUT", "-H", f"Content-Type: {ctype}", "-H", f"Content-Range: bytes {start}-{end}/{size}",
                        "--data-binary", f"@{tmp}", "-D", "-", "-o", "/dev/null", "-w", "%{http_code}", "--max-time", "1800", url],
                       capture_output=True, text=True)
    out = r.stdout
    code = out.strip().splitlines()[-1][-3:] if out.strip() else "000"
    rng = None
    for line in out.splitlines():
        if line.lower().startswith("range:"):
            rng = int(line.split("-")[-1])
    return code, rng


def status():
    r = subprocess.run(["curl", "-sS", "-X", "PUT", "-H", f"Content-Range: bytes */{size}", "-H", "Content-Length: 0", "-D", "-", "-o", "/dev/null",
                        "-w", "%{http_code}", url], capture_output=True, text=True)
    rng = None
    for line in r.stdout.splitlines():
        if line.lower().startswith("range:"):
            rng = int(line.split("-")[-1])
    return r.stdout.strip()[-3:], rng


pos, tries, t0 = 0, 0, time.time()
while pos < size:
    end = min(pos + CH, size) - 1
    code, rng = put(pos, end)
    if code in ("200", "201"):
        pos = size
        break
    if code == "308":
        pos = (rng + 1) if rng is not None else 0
        tries = 0
        print(f"{pos / size * 100:5.1f}%  {pos / 1e6:8.0f} MB  {(pos / 1e6) / max(1, time.time() - t0):5.1f} MB/s", flush=True)
        continue
    tries += 1
    print(f"chunk at {pos} failed (HTTP {code}); retry {tries}", flush=True)
    if tries > 8:
        sys.exit(f"giving up at byte {pos}")
    time.sleep(min(60, 5 * tries))
    sc, rng = status()
    if sc in ("200", "201"):
        pos = size
        break
    pos = (rng + 1) if rng is not None else 0
print(f"done: {size} bytes in {time.time() - t0:.0f} s")
