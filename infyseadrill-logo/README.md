# InfySeadrill logo animation

16 s, 1920x1080, 30 fps, built with [Remotion](https://remotion.dev). Finished video: [`infyseadrill-logo.mp4`](./infyseadrill-logo.mp4).

1. **Infy = technology**: circuits feed the word, then a signal leaves the "y".
2. **Sea + drill**: the sea rises and the signal powers a rig whose pipe and legs are the logo's "i", "l", "l".
3. **Discovery**: an Infy-blue ROV guides the bit to the star under the sea bed.
4. **InfySeadrill**: the star shoots up, the sea drains and leaves the letters, the star lands on the "i".

```sh
npm install
npm run dev      # Remotion Studio
npm run render   # out/infyseadrill-logo.mp4
npm run audio    # regenerate public/soundtrack.wav (python3 + numpy)
```

Timing, colours and camera are in `src/timeline.ts`. If you move a beat, update `scripts/make_audio.py` too.
