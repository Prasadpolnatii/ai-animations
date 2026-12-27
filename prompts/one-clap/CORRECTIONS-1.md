# ONE CLAP: corrections 1 (after G1, and for G2)

Checked on 27 December 2026 between 17:44 and 18:20 IST: branch `one-clap` at `39a9db6`, built and drawn on another computer.

**The landscape of `fort_detail.h` is good. Keep it.** Real paving, stacked granite, the path, the two gates, the clouds: a big step. A full 1080p picture takes about 11 seconds, far under the limit. Your scores are honest; go on like this.

## 1. Replace `one-clap/lens/fort.h` with the `fort.h` beside this file

Two mistakes were in the file you were given. Stills did not show them, the moving film does.

- **The arrival.** From 3.2 to 3.7 seconds the camera shot past the guard, turned round to the empty hill behind him and swung back. It is the trap of chapter 16, number 3: a spline swings beyond a point when the next point is far away. Now the last 38 metres are a brake. Measured: 894 metres in 2.61 seconds (342.5 metres a second), never nearer to him than 2.98 metres, no turn faster than 3.1 degrees a picture.
- **The clap.** The fingertips crossed like an X. Now the hands meet flat, turned against each other, elbows out, as in applause. The distance is measured on the skin, so no finger can go through the other hand. They touch at picture 17 and rest at picture 18; the camera leaves with picture 19.

`fort_detail.h` needs no change for this. Draw 0.50, 0.567, 0.60, 2.55, 3.0 and 3.8 again and look at them.

## 2. The voice: do not record again, these takes are chosen

All 390 takes of casting 52105385946 were measured. Put `selected.json` (beside this file) into `one-clap/audio/takes/` and these takes into `audio/takes/parts/`:

| Passage | Take | Letters a second | Naturalness | Pitch (Hz) |
| --- | --- | ---: | ---: | ---: |
| A1 | `A1-99` | 15.6 | 4.50 | 145 |
| B1 | `B1-114` | 15.7 | 4.46 | 150 |
| C1 | `C1-114` | 14.4 | 4.50 | 154 |
| D1 | `D1-105` | 15.0 | 4.50 | 150 |
| E1 | `E1-91` | 16.5 | 4.47 | 144 |
| F1 | `F1-111` | 15.2 | 4.46 | 147 |
| G1 | `G1-87` | 15.1 | 4.49 | 156 |
| H1 | `H1-107` | 14.2 | 4.50 | 153 |
| H2 | `H2-97` | 16.0 | 4.45 | 162 |
| I1 | `I1-98` | 14.4 | 4.51 | 156 |
| J1 | `J1-92` | 15.7 | 4.49 | 173 |
| K1 | `K1-108` | 12.0 | 4.48 | 166 |
| K2 | `K2-103` | 14.8 | 4.45 | 173 |

Joined with your own `narrate.py` and the rests of `casting.json` the story is 79.9 seconds long, every word is understood, all rests are at least as long as written, and all sentences are equally loud.

One thing stops your script: in **none** of the 30 takes of K1 is the name recognised, because the speech recognition writes "Razak" or "Razaq". Add to `SAME` in `narrate.py`, then `words_of` accepts it:

```python
"-razak": "Razzaq", "razak": "Razzaq", "razaq": "Razzaq", "razzak": "Razzaq", "abdul": "Abdur",
```

The printed script and the captions keep "Abdur Razzaq".

When the takes are saved in the repository, delete only this casting: `bash one-clap/scripts/clean_github.sh 52105385946`.

## 3. Small things in the landscape

- The left gold pennant at (-3.9, z -30) is cut off by the last arch between 0.3 and 0.65 seconds. It looks like an orange piece floating in the air. Either its pole is visible too, or it is hidden until the camera is through the arch.
- The edge of the shadow in the arch on the right is a saw-tooth. Give the wall there a finer mesh or a smoother relief.

## 4. From now on: look at every set in motion

Before you give points to a set, draw it as a small film and look at it picture by picture:

```bash
SET=fort-detail LENS_CACHE='' LENS_SPP=5 build/lens frames out/look 360 640 0 125
```

Measure the mean difference from picture to picture as well (90 x 160, grey). A single high value between low ones is a jump. In this flight it was 35 before and is 19 now.

## 5. Still open for G4, in this order

1. Something answers the sound on its way: 12 to 20 birds burst off the second wall, dust jumps, a goat lifts its head, leaves and pennants flap when the wave passes them.
2. The guard: white cotton coat to the knee tied at the side, sash in blue and gold, wound turban with the diamond clasp. His eyes move first, then his head, then the hand goes to the sword.
3. The horse: muscles, mane and tail as threads, a contact shadow under every hoof. It is the weakest object now (7 to 10 points). Study photographs of a galloping Marwari horse first.
4. The dog: a real eye with a wet light, the inside of the mouth, fur close up, a smooth tail.
5. The diamond: a dark line round the stone, so that its outline is seen against the gold.

## 6. The next steps

1. Do 1, 2 and 3. Push to `one-clap`.
2. Finish G2: `score.py` with the two clocks (chapter 5), then the music as a sketch built on the clap (chapter 11). The loudest beat of the first ten seconds is the clap; at "nobody clapped" there are 1.6 seconds of digital silence.
3. Push voice, score and music sketch as `one-clap/review/G2/voice-and-music.m4a`, write "pushed" and stop. The user listens first.
4. After the OK: G3, the whole film in grey. All 16 shots, right cameras, right times, titles and sound, 270 x 480.
