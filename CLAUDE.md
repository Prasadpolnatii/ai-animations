# calledtoserve reels: project rules

Remotion project in `video/` (1080×1920, 30 fps). Bible / Christian map-and-story reels for @calledtoserve.

## Audio mixing rules (every reel, no exceptions)

Mixing standard code: `video/src/lib/sfxMix.ts`. Full workflow: skill `video/.claude/skills/reel-audio-mix/SKILL.md`.
Python libraries: `video/requirements-audio.txt`, installed into `/home/user/tools/tts-venv`.

1. **Pre-normalise SFX first.** Never put a raw ElevenLabs clip on a timeline.
   - Run `tools/sfx_prenorm.py <names>`. It brings every asset to −20 LUFS, writes it to `public/sfx/lufs20/`, and records its role in `meta.json`.
   - It also high-passes beds at 120 Hz and low-passes them at 6 kHz with pedalboard.
2. **Role-based gain tiers,** in dB below the −16 LUFS narration. `planMix()` enforces these.
   | Role | What it covers | Level |
   | --- | --- | --- |
   | hit | impacts, UI ticks, pops (< 0.8 s) | −8 to −10 dB |
   | whoosh | transitions (0.5–1.2 s) | −12 to −14 dB |
   | bed | fire, water, wind, flood, choir, drones | −16 to −20 dB |
3. **Hard scene clamping, zero bleed.**
   - Every clip has an explicit start and end inside its scene.
   - Any clip that gets shortened takes a 0.3–0.6 s fade-out, and the fade completes 100 ms before the cut.
   - No SFX tail crosses a scene cut or enters a silent music drop.
   - No SFX starts before its scene's cut.
4. **Sidechain ducking on stems.**
   - Render clean stems: voice, music, sfx_bed and sfx_hit.
   - `tools/mix_stems.py` uses the voice as the `sidechaincompress` key. It ducks the music −6 to −8 dB under speech with a 350 ms release, and ducks beds about −3 dB.
   - It then masters to −14.5 LUFS with a −1.0 dBTP true-peak ceiling. The WAV is limited to −2.0 dBTP to leave headroom for AAC. If the encoded MP4 still overshoots, `mux_final.py` re-masters lower automatically.

**The audit is mandatory before every final MP4**, the same as the test-still visual checks.
- Run `tools/audio_audit.py STEMDIR`. It checks voice masking (measured over the voiced slices of each 0.3 s window), scene bleed, dirty silent drops, loudness and true peak, and fails with timestamps.
- Final MP4s are made only by `tools/mux_final.py`. It runs the audit and refuses to mux on any failure. It then re-audits the encoded MP4.

## Other standing rules
- Develop on the session's `claude/...` branch only, and never open PRs unless asked.
- Keep the owner's email private.
- Voice: the channel's Chatterbox narrator (`tools/tts_chatterbox.py`). ElevenLabs is for sound effects only.
- Art: new 3D PNG cut-outs per reel (owner makes them in ChatGPT). Never reuse old art, and never show it full-screen.
- Show test stills before full renders. Render audio and video one after another, never in parallel.
- Label SCRIPTURE / TRADITION / THEORY on screen, and verify facts.
- Visual QA: `video/REEL_QA_CHECKLIST.md`.

## House look for map videos (owner's standard since "Where Jesus Walked")
The owner asked for this film's cameras, 3D land lettering and glowing land in future videos. Reuse `video/walked/` (guide: `video/walked/README.md`) instead of starting over.
- **Camera:** one continuous fall from map to 3D set, plus varied moves (plunge, bank, skim, chase, leap, arc, city flights, views from inside a tomb or doorway). Neighbouring scenes never share a move. Check stills at the start, middle and end of every scene.
- **Land:** real satellite relief, each region with its own glowing border colour, borders that follow real rivers and coasts.
- **Lettering:** place names lie on the land in 3D (`groundText` in `film.js`; raised, extruded letters in `thumb/land.mjs`).
- **People and buildings:** built in 3D code, no PNG cut-outs for this format.
- **No satellite credit on screen.** Put it in the video description (CC BY 4.0).
- **Thumbnails:** `video/walked/thumb/`: `land.mjs` (land with raised letters), `hero.mjs` (sculpted Jesus from behind), `shocked.mjs` + `fillholes.py` (sculpted viewer with a shocked face, for reactions; never put that look on Jesus), `clean.mjs` (film frames without titles), `thumb*.html` + `snap.mjs`. At most 5 or 6 big words, one clear subject, bottom-right corner free for YouTube's time label, checked at 320 px wide.
