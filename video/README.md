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
