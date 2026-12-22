"""Finished render chunks -> one silent film, joined without re-encoding.  Usage: join.py CHUNKS_DIR OUT.mp4"""
import sys, json, subprocess, tempfile, os
from pathlib import Path
d, out = Path(sys.argv[1]), sys.argv[2]; total = json.load(open(Path(__file__).parent / 'timeline.json'))['scenes'][-1]['e']
want = [d / f'{c:05d}.mp4' for c in range(0, total, 120)]; miss = [p.name for p in want if not p.exists()]
if miss: sys.exit(f'missing chunks, run render.mjs again: {miss}')
with tempfile.NamedTemporaryFile('w', suffix='.txt', delete=False) as f: f.writelines(f"file '{p.resolve().as_posix()}'\n" for p in want)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', f.name, '-c', 'copy', out], check=True); os.remove(f.name)
n = int(subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-count_packets', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', out], capture_output=True, text=True).stdout.strip().strip(','))
print('frames', n, 'of', total); sys.exit(n != total)
