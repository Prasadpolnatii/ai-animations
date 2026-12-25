# Telugu scripture recitation

Remotion video (1920x1080, 30 fps): cleaned voice, framed footage, stained glass, light rays and a
scripture panel, all reacting to the speaker's voice.

The source recording is private, so `public/media/` and `out/` are git-ignored.

```bash
npm install
# deep-filter: https://github.com/Rikorose/DeepFilterNet/releases (v0.5.6)
scripts/prepare-media.sh recording.mp4 path/to/deep-filter
npm run dev                                            # preview
npx remotion render Recitation out/recitation.mp4 --crf=20
```

## Adding the verses

`src/verses.json` is empty because the recited passages are not confirmed yet; the panel shows a title
instead. Add entries with times in seconds of the original recording:

```json
[{ "start": 5.0, "end": 14.5, "text": "<Telugu verse>", "ref": "<book chapter:verse>" }]
```
