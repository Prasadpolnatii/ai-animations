# InfySeadrill: an ocean in your pocket

A 25.5 second 3D brand film, 1920 x 1080 at 60 fps, with sound: `infyseadrill-pocket.mp4`.

| Time | What happens |
| --- | --- |
| 0 – 3 s | "Put an ocean in your pocket." The gold star from the logo is the guide. A phone spins up. |
| 3 – 7 s | The star taps the app. The phone lies back, a real ocean rises out of the screen, and an offshore rig drops into it piece by piece on the beat. |
| 7 – 10 s | A whale jumps, live data cards fly out, and the star presses "Start drilling". |
| 10 – 13 s | The camera sinks through the waterline and dives after the star, which is now the drill bit. |
| 13 – 17 s | Through the sea bed and down the borehole to 3,500 m, and gold. |
| 17 – 21 s | The gold bursts into 34,000 grains that pour into the shape of a phone: "Target depth reached." |
| 21 – 25.5 s | The phone turns to dust and writes **Infosys**, which closes up into **Infy**. **Sea** fills with water, **drill** is driven down letter by letter, and the star lands on the i. |

Colours come from the logo file: Infy blue `#0177BD`, navy `#0B2443`, gold `#F0A300`, white.

## Run it

```bash
npm install
npm run preview                       # live in the browser (needs a GPU to run smoothly)
npm run build && node scripts/render.mjs video 4   # full film -> out/video.mp4, 4 browsers in parallel
scripts/mix.sh                        # sound -> infyseadrill-pocket.mp4 (seconds, no re-render)
scripts/sheet.sh look.png "1,5,12,23" # contact sheet of single moments
```

Rendering needs Playwright with Chromium, and ffmpeg.

## How it is made

Three.js, with every frame a pure function of time, so any frame can be drawn alone and frames render in parallel.

- `src/time.js`: all the beats, easing and camera splines. Change the timing here (and in `scripts/mix.sh` for sound).
- `src/main.js`: choreography, logo lockup and the lens: 6 to 9 exposures per frame for real motion blur, plus glow and grade.
- `src/deep.js`: the dive. Extra motion blur follows each pixel using the depth buffer.
- `src/objects.js`: phone, cards, words, whale, and the ocean block, whose shader traces light through the water to the legs and the floor.
- `src/rig.js`: the rig. `src/particles.js`: dust, spray, bubbles. `src/ui.js`: phone screens and data cards.

Music and effects were generated with ElevenLabs. Fonts: Space Grotesk, Inter and JetBrains Mono (SIL Open Font License).
The figures on screen (depth, wave height, rpm, dates) are made up for the story.
