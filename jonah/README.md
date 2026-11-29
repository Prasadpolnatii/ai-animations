# Jonah: Sent East, Ran West

Part of the **Called to Serve** map series (after *Where the 12 Apostles Went*). A ~70-second
vertical (1080×1920, 30 fps) Remotion Short, narrated, on the NASA Blue Marble satellite globe, with
a real-time 3D storm (Three.js) for the climax. Every visual is code: no stock footage, no stickers.

## The story on screen

| Beat | Globe | Jonah |
| --- | --- | --- |
| Hook | Cloud dive onto his homeland, "God said east. He ran **west**." | — |
| The call | Gold route east to Nineveh, Iraq lifts | 1:2 |
| Joppa | Israel lifts, the merchant ship moored off Joppa | 1:3 |
| Tarshish | Dashed intended route to Spain (lifts); the ship sails west with a foaming V-wake | 1:3 |
| Storm | Dark cloud decks roll in over the ship (rain, lightning), dive into the clouds → **3D storm at sea** | 1:4 |
| Overboard | Back on the globe on "…and the sea went calm": splash, rings, the clouds clear to a sunlit sea | 1:15 |
| Great fish | Its shadow glides in, breaks the surface, circles through "Day 1 … Night 3 of 3" | 1:17 |
| Dry land | The fish swims to the Levant coast and releases him (place not stated) | 2:10 |
| Second call, the walk | Route east again; he walks ~900 km to Nineveh | 3:1–3 |
| Nineveh, repentance | Iraq lifts and glows | 3:3–5 |

The header counts **km from Nineveh** live from Jonah's position (`src/story.ts`): it climbs as he
runs west ("← RUNNING WEST") and counts down to 0 as he finally goes east.

## Run

```bash
npm i
npm run dev                                   # Remotion Studio (Jonah, plus the StormTest / FishTest shots)
# narration: split the ElevenLabs take into lines (word timings from Whisper), level, re-score
whisper take.wav --model small --language en --word_timestamps True --output_format json
python audio/split_vo.py take.wav take.json && python audio/level_vo.py && python audio/compose.py
# half-res preview, then the final, each mastered to -15 LUFS / -1.5 dBTP
npx remotion render Jonah out/preview-raw.mp4 --scale=0.5 && bash scripts/master.sh out/preview-raw.mp4 out/jonah-PREVIEW.mp4
npx remotion render Jonah out/raw.mp4 && bash scripts/master.sh out/raw.mp4 out/jonah.mp4
```

## Edit

| What | Where |
| --- | --- |
| Beats: cards, camera, routes, countries | `src/data.ts` |
| Where the ship, storm, fish and Jonah are each frame | `src/story.ts` |
| Ship and wake, storm on the globe, splash, fish shadow, day/night | `src/components/StoryOverlays.tsx` |
| The 3D storm (sea, sky, ship, rain, lightning, lanterns, spray) | `src/storm/`, `src/StormTest.tsx` |
| The 3D underwater test (optional) | `src/deep/`, `src/FishTest.tsx` |
| Pacing (narration-driven), the storm insert window, word marks | `src/timeline.ts`, `src/narration.json` |
| Score sections | `audio/compose.py` |
| Sound effects | `src/components/Soundtrack.tsx`, `public/audio/` (made with earshot) |

## Sources

The book of Jonah, chapters 1–3; 2 Kings 14:25 (his home, Gath-hepher). Distances are great-circle
measurements on the map: Joppa–Nineveh ~909 km, Joppa–Tarshish ~3,827 km. Tarshish is *probably*
Tartessos in southern Spain (others say Sardinia or Tarsus). The text does not say where the storm
struck or where the fish released him; the map shows a likely place for each and says so.

## Credits

Satellite imagery: NASA Earth Observatory, Blue Marble Next Generation (public domain). Borders:
Natural Earth. Flags: flag-icons (MIT). Narration: ElevenLabs. Music: original (`audio/compose.py`).
Sound effects: made with [earshot](https://github.com/Leonxlnx/earshot).
