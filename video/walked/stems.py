"""Clean stems from the planned cues (same gains and fades as src/lib/sfxMix.ts clipGain), for tools/mix_stems.py.
Usage (tts-venv, from video/): stems.py STEMDIR VOICE_WAV [MUSIC_WAV]     needs STEMDIR/cues.json from tools/cuesheet.mjs walked/cues.ts"""
import sys, json, os
import numpy as np, soundfile as sf
d, voice = sys.argv[1:3]; music = sys.argv[3] if len(sys.argv) > 3 else None; SR = 48000
c = json.load(open(d + '/cues.json')); n = round(c['duration_s'] * SR); st = {'sfx_bed': np.zeros((n, 2), 'f'), 'sfx_hit': np.zeros((n, 2), 'f')}
def rd(p):
    x, r = sf.read(p, dtype='float32', always_2d=True); assert r == SR, (p, r); return np.repeat(x, 2, 1) if x.shape[1] == 1 else x[:, :2]
for q in c['plan']:
    x = rd(f"public/sfx/lufs20/{q['n']}.wav"); s, e = q['start'] / 1000, q['end'] / 1000; a = max(s, q['sceneStart'] / 1000, 0); i0 = round((a - s) * SR); m = min(round((e - a) * SR), len(x) - i0)
    if m <= 0: continue
    t = a + np.arange(m) / SR; g = np.full(m, q['gain'], 'f')
    if q['fadeOut'] > 0: g *= np.clip((e - t) / (q['fadeOut'] / 1000), 0, 1)
    if q['role'] == 'bed': g *= np.clip((t - a) / .35, 0, 1)          # beds breathe in, no hard start
    elif a > s: g *= np.clip((t - a) / .03, 0, 1)
    p = round(a * SR); m = min(m, n - p); st['sfx_bed' if q['role'] == 'bed' else 'sfx_hit'][p:p + m] += x[i0:i0 + m] * g[:m, None]
for p in ('voice_raw', 'music_raw', 'sfx_bed_raw'):
    if os.path.exists(f'{d}/{p}.wav'): os.remove(f'{d}/{p}.wav')
fit = lambda x: np.vstack([x[:n], np.zeros((max(0, n - len(x)), 2), 'f')])
sf.write(d + '/voice.wav', fit(rd(voice)), SR); sf.write(d + '/music.wav', fit(rd(music)) if music else np.zeros((n, 2), 'f'), SR)
for k, x in st.items(): sf.write(f'{d}/{k}.wav', x, SR)
print('stems', round(n / SR, 2), 's', len(c['plan']), 'clips')
