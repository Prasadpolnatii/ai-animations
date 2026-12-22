# Sound Sync

A 15-second Remotion video (1920×1080, 30 fps) where every word lands on a sound.

```console
npm install
npm run dev      # preview and edit in Remotion Studio
npm run render   # write out/sound-sync.mp4
npm run sounds   # regenerate the sound effects and music
```

## Change the text or timing

Everything is in [`src/timing.ts`](src/timing.ts). Text, animation and sound all
read from it, so moving a number moves all three together.

- `LINES`: the words, and the frame each one is spoken on
- `SCENES`: when each scene starts and how long it lasts
- `MOMENTS`: single events such as the click, the launch and the silences
- `CUES`: every sound effect and its volume

One frame is 33 ms. The music is 120 bpm, so one beat is exactly 15 frames.

## Change the voice

Each spoken line is a file in `public/voice`, and starts one frame (33 ms)
before its first word. After replacing one, update that line's word offsets in
`LINES`. Set `voice: null` to show a line without a voice.

## Where the sounds come from

- Effects and music are synthesized by `scripts/make-sounds.mjs`. No samples.
- The voice was generated with ElevenLabs ("Justin Case").
- The font is Geist, under the SIL Open Font License (`public/fonts`).
