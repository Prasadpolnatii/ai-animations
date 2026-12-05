# calledtoserve map reels (Remotion)

Vertical 1080×1920 / 30 fps "story on a map" reels in the style measured in `../analysis/`:
voice from frame 1, a moving satellite map, every place/person popping in ~100 ms after it is named,
cartoon characters, title slams, small 1–3-word captions, a music bed under the voice, and an ending
that returns to the opening frame so the reel loops.

First episode: **`JonahReel`**, "Why did Jonah run the wrong way?" (59 s).

## Run

```bash
npm i
npx remotion studio                       # preview / scrub
npx remotion render JonahReel out/jonah-reel.mp4 \
  --browser-executable=/opt/pw-browsers/chromium   # only needed in the cloud container
```

## How an episode is made

1. **Script**: `src/<episode>/script.json`, a list of lines `{who, text, gap}`; `who` maps to a voice.
   Keep it ~170–200 words per minute and 60–90 s, with the beat structure from `../analysis/README.md`.
2. **Voice-over**: `tools/tts.py` uses Kokoro (open-weight, Apache-2.0, free, runs locally):
   ```bash
   pip install kokoro soundfile          # needs PyTorch
   python tools/tts.py src/jonah/script.json public/jonah
   ```
   You can swap in your own recorded voice or ElevenLabs: just drop the file at `public/<episode>/vo.wav`.
3. **Word timings**: `whisper public/jonah/vo.wav --model small --language en --word_timestamps True --output_format json`,
   then save `[{w, s, e}]` (ms) as `src/<episode>/words.json`.
4. **Animate by word**: in the episode component, every graphic is keyed with `F('word', nth, offsetMs)`,
   the frame when that word is spoken. Change the voice-over → regenerate `words.json` → everything re-syncs.
5. **Music & SFX**: `tools/audio.py` synthesizes a royalty-free bed + whoosh/pop/boom/thunder/splash/gulp kit.

## Building blocks (`src/components`)

| Component | Use |
|---|---|
| `MapLayer` | graded NASA Blue Marble satellite map (world + high-res Mediterranean/Mesopotamia mosaic); `parchment` cross-fades to the baked engraved Bible-era version |
| `cameraAt` (`lib/camera.ts`) | eased zoom/pan keyframes; zoom keeps its target steady |
| `Pin`, `Region`, `Route`, `Counter` | map pins with labels, territory fills (real borders, white edge, 3D lift, glow, rivers), self-drawing dashed routes (optionally with a moving icon), counting numbers |
| `SerifSlam`, `GlowSlam` | big serif 3D swoop titles / bold glowing word slams (auto-fit so long words never clip) |
| `Watermark` | subtle `@calledtoserve` handle, bottom-right |
| `Captions` | 1–3 word captions at 70 % height built from word timestamps |
| `VerseBadge` | gold scripture-reference pill |
| `SpeechBubble` | comic dialogue bubbles |
| `Chibi` (+ `Jonah`, `Soldier`, `King`, `Sailor`, `Citizen`), `Ship`, `Fish`, `City`, `Ticket` | cast and props: your PNGs from `public/cast/` (see [CAST.md](CAST.md)), else the built-in SVG drawings |
| `Storm`, `LightRays`, `Steam`, `Wake`, `Ripples`, `CloudWipe` | effects; `CloudWipe` hides an era switch (satellite ↔ parchment) under a cloud fly-through |

## Map data and looks

* `tools/geo.py`: territory shapes. Ancient frontiers are drawn by hand only inland; everywhere else they are cut by
  **Natural Earth 10m** coastline, lakes and rivers (public domain), so fills hug the real shoreline, the Sea of Galilee,
  the Dead Sea and the Euphrates. Output: `src/<episode>/geo.json`.
* `tools/grade.py`: bakes the two map looks from the original NASA mosaics in `assets/`:
  `public/world.jpg` and `region.jpg` (deep teal bathymetry, shelf glow, CLAHE terrain contrast, sharpening) and
  `public/*_parch.jpg` (sandy-tan land, muted teal sea, inked coast with engraved offshore lines, rivers; modern
  reservoirs removed). The region mosaic is blended into the world one so the seam is invisible.
* `tools/paper.py`: screen-space paper grain used on top of the parchment look.

```bash
# Natural Earth geojson: https://github.com/nvkelso/natural-earth-vector/tree/master/geojson
#   ne_10m_land, ne_10m_lakes, ne_10m_rivers_lake_centerlines
pip install shapely opencv-python
python tools/geo.py <ne_dir> src/jonah/geo.json
python tools/grade.py <ne_dir> assets public
```

## Map imagery for other regions

`assets/region_src.jpg` covers lon −12…52, lat 18…48 (Spain → Persia, Turkey → Egypt), which is enough for most
Old and New Testament stories. For other areas, fetch NASA GIBS `BlueMarble_ShadedRelief_Bathymetry`
tiles (EPSG:4326, level 6) for the new bounds and update `REGION` in `MapLayer.tsx`.

## Audio tools (local, no credits)

Both engines live outside the repo in `/home/user/tools/` (each in its own venv: they pin different PyTorch
versions). Rebuild a fresh machine with the commands under "Setup". No GPU is needed; on a CUDA GPU both pick it
up automatically.

### Music: ACE-Step 1.5 → `tools/music_ace.py`

Instrumental underscores by mood, BPM and key. Always instrumental (`[Instrumental]`).

```bash
/home/user/tools/ace-venv/bin/python tools/music_ace.py --preset reverent --bpm 72 --key "D minor" --duration 60 \
    --out public/music/<episode>-reverent.wav
/home/user/tools/ace-venv/bin/python tools/music_ace.py --caption "dark storm underscore, taiko, low brass" \
    --bpm 90 --key "D minor" --duration 30 --takes 3 --out public/music/storm.wav   # storm-1/2/3.wav
```

* Presets: `reverent`, `storm`, `tension`, `wonder`, `triumph`, `sorrow`, `journey` (text in the script);
  `--caption` adds to or replaces them. `--time 3` for 3/4, `--seed` for repeatable takes.
* Tier is automatic. On a CUDA GPU it uses ACE-Step's VRAM tier table: language model "thinking", offload and
  INT8 as memory allows. On CPU it runs the 2B turbo model alone, cast to bfloat16 (float32 runs out of memory
  on 16 GB).
* This 4-core / 16 GB container: 60 s of music in ~110 s (+10 s load), peak ~12 GB RAM. Run one at a time.
* Don't use ACE-Step's own `cli.py`, Gradio UI or API server here: they clear `HTTPS_PROXY` on start-up. The
  wrapper calls the Python API directly.

### Voice-over: Chatterbox → `tools/tts_chatterbox.py`

Drop-in for `tools/tts.py` (Kokoro): same `script.json` in, same `vo.wav` + `lines.json` out. It adds
expressive delivery and zero-shot cloning from a 10–15 s clip of one clean speaker.

```bash
/home/user/tools/tts-venv/bin/python tools/tts_chatterbox.py src/jonah/script.json public/jonah
/home/user/tools/tts-venv/bin/python tools/tts_chatterbox.py src/jonah/script.json public/jonah --only 12,13
```

Add a `chatterbox` block to `script.json` (Kokoro's `voices`/`speed` are ignored):

```json
"chatterbox": {
  "N":      {"ref": "../../assets/voices/narrator.wav", "exaggeration": 0.5, "cfg": 0.5},
  "SAILOR": {"ref": "../../assets/voices/sailor.wav",   "exaggeration": 0.85, "cfg": 0.3},
  "JONAH":  {"ref": "../../assets/voices/jonah.wav",    "exaggeration": 0.6}
}
```

* `ref`: path relative to `script.json`; omit it for Chatterbox's built-in voice.
* `exaggeration`: 0.25 flat, 0.5 natural, 0.7–1.0 dramatic.
* `cfg`: 0.5 default; about 0.3 steadies fast or shouted lines.
* A line can override any of these.
* Lines are cached in `<out>/lines/`; `--only` re-takes just those lines. Then regenerate `words.json` with
  Whisper (see "How an episode is made").
* Speed: about 8 s per second of speech on this CPU, peak ~5.5 GB RAM.
* Only clone voices you have the right to use. Output carries Resemble's inaudible Perth watermark.

### Setup (fresh machine)

```bash
mkdir -p /home/user/tools && cd /home/user/tools
# ACE-Step 1.5 (Python 3.12, CPU torch; on a CUDA box use `uv sync` in the repo instead)
git clone --depth 1 https://github.com/ACE-Music/ACE-Step-1.5
uv venv --python 3.12 ace-venv && export VIRTUAL_ENV=$PWD/ace-venv
uv pip install torch==2.10.0 torchvision==0.25.0 torchaudio==2.10.0 --index-url https://download.pytorch.org/whl/cpu
uv pip install "transformers>=4.51.0,<4.58.0" "diffusers>=0.37.0" "gradio==6.2.0" matplotlib scipy soundfile loguru \
  einops accelerate fastapi diskcache "uvicorn[standard]" python-multipart numba vector-quantize-pytorch torchcodec \
  "torchao>=0.16.0,<0.17.0" toml peft lycoris-lora lightning tensorboard modelscope typer-slim pytorch-wavelets \
  pywavelets "setuptools<72" python-dotenv huggingface_hub --extra-index-url https://download.pytorch.org/whl/cpu \
  --index-strategy unsafe-best-match
uv pip install --no-deps -e ACE-Step-1.5
(cd ACE-Step-1.5 && ../ace-venv/bin/python -c "from huggingface_hub import snapshot_download; \
  snapshot_download('ACE-Step/Ace-Step1.5', local_dir='checkpoints')")          # ~10 GB
# Chatterbox (Python 3.11, torch 2.6 CPU); setuptools<81 keeps pkg_resources for the watermarker
uv venv --python 3.11 tts-venv && export VIRTUAL_ENV=$PWD/tts-venv
uv pip install torch==2.6.0 torchaudio==2.6.0 --index-url https://download.pytorch.org/whl/cpu
uv pip install chatterbox-tts==0.1.7 "setuptools<81" --extra-index-url https://download.pytorch.org/whl/cpu \
  --index-strategy unsafe-best-match                                              # model (~3 GB) downloads on first run
```

### Remotion skills

`npx skills add remotion-dev/skills --agent claude-code -y` installed 14 Remotion skills into `.claude/skills/`
(maps, captions, render, studio, …); `skills-lock.json` pins them. Restore with `npx skills install`.
