# EVERGREEN: the village that grew on a tree

*2:58 · 16:9 · 24 fps · every frame rendered from code*

## The idea

Far above the clouds stands one colossal fir. A village has grown up it in a spiral: a railway, a market, a church, and homes that hang from the boughs as lit glass baubles.

Every winter the star at the top goes dark, and the tree goes dark with it.

Once a year a small red steam train, the **Ember Express**, crosses the cloud viaduct carrying a single glowing ember in a glass lantern. As it climbs, every window it passes wakes up. When the ember reaches the top the star ignites, and then, across the clouds, the *other* trees begin to answer.

**In one line: one small light wakes the world.**

## Why it isn't the reference

| The reference | EVERGREEN |
|---|---|
| A village *around* a Christmas tree | The tree *is* the village; the whole world is vertical |
| A model assembling itself | A journey with something to lose: the ember |
| Day turns to night | Darkness turns to light, and one character causes it |
| Santa flies past | The sleigh appears only because the world is lit again |

Kept from the reference, because it is what you liked: blue-hour snow against tungsten windows, miniature-set charm, dense string lights, soft bloom, real camera moves.

## Rules of the look

1. **Only the ember is warm** until it touches something. Every warm light on screen can be traced back to it.
2. **Cold is blue-violet, never grey.** Moon and dusk do the lighting until the lamps wake.
3. **The camera has weight.** Cranes, dollies and one helicopter orbit, with no weightless game-camera swoops.
4. **Everything lands on the bar.** 96 BPM, 1 bar = 2.5 s = 60 frames. Cuts, ignitions and bells fall on downbeats.

## Storyboard

Timed to the delivered score, *Winter Journey* (2:58, 96 BPM). 22 shots, 4,272 frames. Shot numbers match `src/feature.h`.

| Shot | Time | Music | What happens |
|---|---|---|---|
| | | | **I. The dark** |
| 01 | 0:00 | Theme, alone | The cloud viaduct. The train tears past the lens; the camera cranes up and the dark giant is revealed. |
| 02 | 0:11.3 | 2nd phrase | A dark attic. A child breathes on a frosted pane, wipes a circle, and sees one light moving on the clouds. |
| 03 | 0:18.7 | 3rd phrase | The dead star, crusted with snow. The camera falls past it to the tiny train far below. |
| 04 | 0:26.3 | 4th phrase | Root Station. A dark platform, waiting faces, a train rolling in. |
| 05 | 0:34.0 | **Near silence** | The same take, unbroken: the camera drifts in on the stationmaster, who holds a cold lantern up to the ember. **At 0:39.1 it catches.** |
| | | | **II. The climb** |
| 06 | 0:41.9 | Pizzicato | Steam, rods and wheels. She takes the hill. |
| 07 | 0:46.9 | Piano | Beside the locomotive as the first street wakes, window by window. |
| 08 | 0:54.4 | Strings enter | The market lane. A wave of bulbs runs overhead and heads turn. |
| 09 | 1:04.9 | | A bauble home. The whole village curves across its glass, then through the round window a family lights its own small tree. |
| 10 | 1:12.5 | | A skating pond. The train crosses the ice upside down; the church doors open. |
| 11 | 1:20.5 | Racing up | Time-lapse: the line of light winds up the tree, into weather. |
| | | | **III. The cold** |
| 12 | 1:34.9 | Breaks off | The storm. One turn from the top the train stalls and the ember gutters. |
| 13 | 1:39.2 | Very low | From far out: the windows go dark, down and down, until one dull coal is left. |
| 14 | 1:44.1 | Theme returns, tender | The child has the stationmaster's lantern, and does not wait for anyone. |
| 15 | 1:50.0 | | A thread of hand lanterns climbs the tree. |
| 16 | 1:55.2 | Swell | Each villager gives a flame back. The great ember answers. |
| | | | **IV. The star** |
| 17 | 2:01.5 | Held breath | The ember leaves its lantern and rises. **At 2:08.1 the star ignites.** |
| 18 | 2:13.1 | Full orchestra | Colour pours down the tree onto a cheering crowd. |
| | | | **V. The world** |
| 19 | 2:19.9 | Theme complete | Beside the star: across the clouds, the other trees begin to answer. |
| 20 | 2:28.9 | Cymbal | The child on the stationmaster's shoulders. The sleigh goes by, close enough to wave at. |
| 21 | 2:36.6 | | The whole world lit. The title at 2:45.6. |
| 22 | 2:53.0 | Last notes | One tree at the edge of the world is still dark. A tiny headlamp sets out towards it. |

Act III is the heart of the film. The ember gave the village its light; now the village gives it back.

## Sound

Effects by ElevenLabs, placed by `audio/mix_film.py` against the cut above and tuned to the score: the whistle and the bells are re-pitched to whichever key the music is in at that moment (F major to D minor, A major under the storm, D major once the star is lit).
