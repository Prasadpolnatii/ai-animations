# The Hidden Player

A vertical film of 66 seconds (YouTube Shorts, Instagram Reels). The Book of Esther as a living board game: Haman throws dice for the
day on which a whole nation is to die. The book never mentions God. But on the board somebody else is playing: four strange moves turn
everything round. Seen from above, the four moves are four letters.

In Esther 5:4 the queen says four words in a row, "let the king and Haman come today": יבוא המלך והמן היום. Their first letters are
י ה ו ה, the name of God.

**Status:** finished in 4K (2160×3840, 30 pictures a second, 66 seconds).

## The film

One continuous flight over one stage: a Persian board of 72 × 140 stone blocks. No lines are drawn on the map. The blocks turn over, rise,
sink, go black and turn to gold, and each new picture is made of the one before.

| Seconds | Scene | On the picture |
|---|---|---|
| 0–3.9 | Two dice fall out of the dark; we fall with them, land, and dive into the single dot | HE ROLLED DICE · A NATION WOULD DIE |
| 3.9–8 | The dot becomes night over a sea of golden Hebrew letters: the real text of Esther. A light runs over it and finds nothing | THIS IS IN THE BIBLE · 0 TIMES |
| 8–9.4 | The map comes as a flood of turning blocks, taller than the camera, and throws us into the sky | |
| 9.4–11 | Straight down on the empire: its provinces jump up, one after another, in gold | 127 PROVINCES |
| 11–13.6 | A dive through the letter D of INDIA, over Persia, to ETHIOPIA | INDIA · ETHIOPIA |
| 13.6–18.3 | The order falls on Susa. Black knights leap out, a black tide follows; for a moment the empire is one small planet; a horse jumps over the lens | ONE DAY · EVERY JEW · YOUNG AND OLD · MUST DIE |
| 18.3–20.4 | From above: the map in the dark, only its coasts in gold. One square turns over by itself | SOMEONE ELSE IS PLAYING |
| 20.4–25 | A queen rises out of the stone | MOVE 1 · NOBODY KNOWS |
| 25–29.8 | The hall shoots up, spears cross; over her crown, head over heels, and down in front of her as she walks | UNINVITED = DEATH · SHE WALKS IN |
| 29.8–33 | The king from above: his sceptre races round like the hand of a clock | MOVE 2 |
| 33–39 | The floor opens like a book, and a light reads it to the last word, a name | MOVE 3 · A JEW |
| 39–43.9 | The gate opens; who comes in, with the dice beside him | MOVE 4 · THE MAN WITH THE DICE |
| 43.9–46.2 | The floor gives way under him, and we fall after him | |
| 46.2–50.3 | The black board turns to gold | CHECKMATE · 4 MOVES |
| 50.3–59.5 | Up, and up: the golden map becomes four words. The four letters stand up | LOOK FROM ABOVE · YHWH · NEVER MENTIONED · NEVER MISSING |
| 59.5–62.3 | Down, and between the golden letters as through a canyon | |
| 62.3–66 | Time runs backwards: the dice rise to where they began, and the film can start again without a seam | COMMENT: YOUR MOVE LORD |

26 hooks, never more than 5 seconds apart, and never two texts at once (`node checks/hooks.mjs`).

## Facts and sources

- **The story**, World English Bible: the lot (3:7), the order against all Jews in one day (3:13), 127 provinces "from India even to Ethiopia" (1:1), the
  orphan who becomes queen (2:7, 2:17) and keeps her people secret (2:20), death for whoever comes uninvited (4:11), "If I perish, I perish" (4:16), four words (5:4),
  the king who cannot sleep, the book, Mordecai's name, and Haman at the door (6:1–4), Haman's end on what he had built for Mordecai (7:9–10).
- **Dice.** The Bible says they cast "Pur, that is, the lot" (3:7). What it looked like is not told; the film shows it as dice.
- **"Never mentions God. Not once."** True for the Hebrew text, which this film uses (letters counted in `assets/esther.json`: the name occurs 0 times).
  The old Greek version has additions that do mention God. Esther is not the only such book: the Song of Songs has no clear mention either
  ([Book of Esther](https://en.wikipedia.org/wiki/Book_of_Esther)). So the film does not say "the only book".
- **The four letters** are in the Hebrew text of 5:4, one word after the other. This has been pointed out at least since Bachya ben Asher (13th century), and some old
  manuscripts mark them ([Esther 5](https://en.wikipedia.org/wiki/Esther_5)). Whether the writer meant it, nobody can prove.
- **Checkmate** comes from Persian *shāh māt*, "the king is helpless" ([Checkmate](https://en.wikipedia.org/wiki/Checkmate)).
- **The dice again.** The lot is thrown, but every decision comes from the Lord (after Proverbs 16:33).

What is ours: the game is a picture. Chess reached Persia about a thousand years after Esther. The outline of the empire is drawn by hand after the usual maps
of about 480 BC, and its 127 provinces are our own division, because only their number is known. Heights are shown about 25 times steeper than they are.
The king's book in the film shows Esther 5:13–6:2, not the lost chronicle of Persia.

## How it is made

- `lens/`: our own picture engine in C++20 on Embree 4. Every picture is made of light paths that bounce between polished stone, gold and lapis
  (`trace.h`), cleaned with Intel's Open Image Denoise and evened out over time (`develop.h`). Every block, piece, lamp and the camera are one play
  (`play.h`, `flight.h`), computed from the clock in `src/score.json`.
- `map/`: real heights, coasts and rivers, cut into blocks. `assets/lettering.py`: the text of Esther, the king's book, the four words. `assets/dice.cpp`: the throw is
  a real simulated throw, chosen so that the first die shows its single dot to the camera.
- `audio/`: the narrator's takes, our own score and effects (`soundtrack.py`). Four moves, four bell notes; when the four letters stand up, they return as one tune.
  The engine writes down when every block turns and how near it is (`build/lens sound`), and every one of them is heard.
- `src/`: titles as stones that turn over, and the captions, in React and Remotion. Black stones are the enemy's, ivory and gold the other Player's.

```bash
npm install
bash scripts/assets.sh                              # the map and the letters
OIDN=$(bash scripts/tools.sh) bash lens/build.sh    # the denoiser, and the engine
build/lens sound audio/heard.json 0 0 0             # what the sound needs to know
python audio/narrate.py && python audio/hear.py && python audio/voice.py && python audio/soundtrack.py
bash scripts/pictures.sh 1080 && bash scripts/finish.sh 1080      # -> out/his-move-1080x1920.mp4
```

Checks for the finished film: `bash checks/film.sh FILM`, `python checks/steps.py FILM` (does every picture move on?), `python checks/stones.py REF FILM` (is every title
stone there?), `python checks/sync.py FILM` and `python checks/hear_mix.py public/audio/mix.wav`.

Or let GitHub's computers draw it: set `"film": "his-move"` in `.github/render.json` and push (`.github/workflows/render.yml`). About 60 pieces are best: GitHub's computers
differ up to two and a half times in speed, and the fast ones then take more of them. Before starting, look whether another film is being drawn. Afterwards, clear only
your own run with `bash scripts/clean_github.sh RUN_ID`.

## Credits for the video description

Heights: Terrain Tiles (SRTM, ETOPO1 and others). Coasts, lakes and rivers: Natural Earth. Hebrew text: Masoretic text (consonants). English quotes: World English Bible.
Fonts: Frank Ruhl Libre, Montserrat, Inter, Oswald (SIL Open Font License). Voice: Chatterbox. Music and sound effects: made for this channel.
