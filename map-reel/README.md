# Hidden Bible Maps: animated 9:16 reels

Remotion project for short vertical map reels with motion design and sound design.

**Reel #1: Paul's shipwreck (Acts 27–28).** 276 people, 14 days lost at sea, zero deaths. See [SCRIPT.md](SCRIPT.md) for the full script, voiceover and sources.

## Run

```bash
npm i
node scripts/make-sfx.mjs        # synthesizes all SFX + music bed into public/sfx/
npm run dev                      # Remotion Studio preview
npx remotion render PaulShipwreckReel out/paul-shipwreck-reel.mp4
```

If Remotion cannot download its own Chrome (restricted network), point it at a local
Chrome Headless Shell: `REMOTION_BROWSER=/path/to/chrome-headless-shell npx remotion render ...`

## Structure

- `src/timeline.ts`: every scene's timing, story beats and on-screen captions (with Bible references)
- `src/scenes/`: Hook (storm), Voyage (animated map), DriftMath, MaltaToday, CTA
- `src/components/MedMap.tsx`: d3-geo Mercator map with animated camera, routes, ship, pins and labels
- `src/components/Storm.tsx`: rain, lightning bolts and flashes
- `src/SoundTrack.tsx`: music bed, storm ambience and every SFX hit, synced to frames
- `scripts/make-sfx.mjs`: procedural audio (thunder, rain, creak, whoosh, boom, riser, chime, ticks, music)
