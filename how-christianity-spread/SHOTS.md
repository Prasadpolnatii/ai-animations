# To the Ends of the Earth: the cinematic shots

Goes with `SCRIPT-v2.md` (scene numbers S1–S38, estimated times). Status: **plan for your approval.**

## The idea

Like a big film that keeps raising the stakes, the map never runs long without a moment that
lifts you out of your seat. **12 cinematic shots in about 10:40: one every 50 seconds.** Each lands on
the strongest moment of its chapter, so the rhythm is: map, set piece, map, set piece.

Between them, the map has its own showpieces: Nicaea's 300 lines converging, Ezana's coin flipping, the
Tordesillas line slicing the globe, the map turning south. So there is never more than about 30 s
without something new to look at.

Shots come from two places, as in our other films:
- **Veo** (you generate them in Google Flow): photoreal places and crowds. 16:9, 1080p, 8 s, no
  text. We mute their audio, crop 1.07× to remove the Veo mark, retime to the scene, and add our own
  sound (as in Before He Was Two).
- **3D** (built in code, Three.js): the ocean shots, from Jonah's storm engine (`jonah/src/storm`:
  ocean, ship, spray, rain, lightning), and the opening and closing globe.

The facts rule holds for pictures too:
- Every shot shows a documented event or a real place, and nothing legendary.
- No face of Jesus or the apostles: people are seen from behind, in silhouette, or at a distance.
- Hard moments (persecution, conquest, the slave trade) are shown symbolically, never as violence.
- PUBLISH.md will tick YouTube's "altered or synthetic content" box for the Veo shots.

## The 12 shots

| # | Time (est.) | Scene | Shot | Source | Why it grips |
| --- | --- | --- | --- | --- | --- |
| 1 | 0:00 | S1–S2 | **From space to Jerusalem**: the globe turns, then a dive through the clouds onto Jerusalem at dawn, where the map takes over | 3D (ours, the Before He Was Two dive) | the opening "wow"; the promise is spoken over it |
| 2 | 1:01 | S4 | **Pentecost**: inside a stone house in Jerusalem, a group seated in silhouette; a rushing wind stirs the curtains and lamps, and small flame-like lights rest above each of them (Acts 2:2–3; the crowd gathers outside afterwards, 2:6) | Veo | the first miracle of the story, told exactly as Acts tells it |
| 3 | 1:28 | S6 | **In chains to Rome**: a Roman grain ship under sail on a grey sea; a prisoner in a plain tunic seen from behind, chained at the rail | Veo | "reached Rome in chains" (Acts 27–28:20) |
| 4 | 2:07 | S8 | **Perpetua's cell**: a small oil lamp in a dark stone cell, a hand writing on papyrus by its light; no face | Veo | the stakes, shown quietly |
| 5 | 3:00 | S12 | **Nicaea**: dawn over a lake; a Roman lakeside city with walls; lines of travellers in robes arriving on roads and in boats | Veo | a gathering from Spain to Persia: the map's 300 lines become people |
| 6 | 4:05 | S15–S16 | **The Danube crossing**: a great river at dusk, crowds and wagons crossing on rafts and boats, campfires on the far bank | Veo | "the empire's borders did not hold" |
| 7 | 4:25 | S17 | **Patrick's return**: a small boat on a dark, wind-whipped sea, green cliffs ahead in morning light | Veo | the former slave going back: the first teaser paid off |
| 8 | 5:05 | S19 | **The stone in the earth (1620s)**: workers with lanterns clear soil from a tall carved stone tablet; the camera rises up its face to a cross carved above clouds | Veo | the mystery shot: a Christian stone buried in China |
| 9 | 6:50 | S25 | **Constantinople, 1453**: dawn over the immense land walls; smoke from cannon fire; across the city, the great dome of Hagia Sophia catches the first light. Then a held shot of the dome. | Veo (2 clips) | the climax of the first half: the biggest held moment in the film |
| 10 | 7:15 | S26–S27 | **Into the Atlantic**: a caravel under full sail at sunrise on a long ocean swell, spray at the bow | 3D (Jonah's ocean + ship, reskinned as a caravel) | "another door was about to open, across the ocean" |
| 11 | 8:00 | S29 | **The crossing**: night sea, a dark hull passing slowly, no figures, one lantern, a long sombre hold | 3D (Jonah's ocean, at night) | the hardest truth in the film, told with restraint |
| 12 | 9:40 | S34 | **Mosi-oa-Tunya**: from the air, the river breaks into the gorge; a pillar of mist rises into the sun | Veo | wonder before the finale |

Also, the finale: the outro (S38) returns to the 3D globe from space, every route of the film glowing at
once (ours).

**Suspense before each shot.** The music thins and a low tone rises in the 2 s before a set piece. The
shot lands on the narration's hook word ("the unthinkable", "in chains", "a stone slab"). Three
shots get a held breath with no narration (1453: 3 s; the Atlantic: 2 s; the crossing: 2 s), added as
picture pads, so **the takes do not change for this**.

## Google Flow (Veo) prompts

For every clip: **16:9, 1080p, 8 seconds, photoreal, cinematic, natural light, no text, no captions, no
logos.** Generate 2 takes of each if you can; I'll choose and retime.

**Shot 2: Pentecost**
> Interior of a large stone house in ancient Jerusalem in the morning, light coming through a high window.
> A group of men and women in simple robes sit together on the floor, seen from behind and in soft
> silhouette, no faces in close-up. A sudden rushing wind sweeps through the room, lifting the curtains
> and making the oil lamps flare. Small flickering flame-like lights appear and rest above each person's
> head. Slow push-in from behind the group, warm golden light, cinematic, photoreal.

**Shot 3: In chains to Rome**
> A large ancient Roman grain ship with one big square sail on a grey, choppy Mediterranean sea under
> heavy clouds. On deck, seen from behind, a man in a plain tunic stands at the rail with an iron chain
> on his wrist, Roman soldiers nearby. Slow lateral tracking shot along the hull, spray, overcast
> light, cinematic, photoreal, no faces visible.

**Shot 4: Perpetua's cell**
> A small dark stone prison cell in Roman Carthage, night. A single clay oil lamp flickers on the
> floor. A woman's hand writes on a sheet of papyrus with a reed pen by the lamplight; only the
> hand and the page are seen. Very slow push-in, warm lamplight, deep shadows, cinematic, photoreal.

**Shot 5: Nicaea**
> Dawn over a calm lake in Asia Minor. On its shore, a walled Roman city with towers and a basilica.
> Along the roads and in small boats on the lake, lines of travellers in long robes arrive toward the
> city gates. Slow aerial drone shot gliding toward the city, mist on the water, soft golden light,
> cinematic, photoreal, no close-up faces.

**Shot 6: The Danube crossing**
> A very wide river at dusk in late antiquity. Crowds of people with wagons, horses and bundles cross on
> rafts and small boats toward the far bank, where campfires glow. Low clouds, the last light on the
> water. Slow aerial shot rising over the river, cinematic, photoreal, figures at a distance.

**Shot 7: Patrick's return**
> A small wooden boat with a patched sail on a dark, wind-whipped northern sea, waves breaking. Ahead,
> green cliffs and a rocky coast emerge from mist in the early morning light. A lone figure in a dark
> cloak sits at the bow, seen from behind. Slow push-in from behind the boat, cinematic, photoreal.

**Shot 8: The stone in the earth**
> Night, early 1600s China, outside a city. Workers in simple clothes with paper lanterns clear earth
> from a tall carved stone tablet, about three metres high, standing in a pit. The camera rises slowly up
> the stone's face: columns of carved Chinese characters, and at the very top a small carved cross above
> stylised clouds and a lotus. Warm lantern light, dust in the air, cinematic, photoreal.

**Shot 9a: Constantinople, the walls (1453)**
> Dawn, 1453. The immense triple land walls of Constantinople stretch into the distance, towers and
> battlements, smoke drifting from cannon fire outside the walls. Beyond, across the city, the great
> dome of Hagia Sophia catches the first sunlight. Slow aerial shot moving along the walls toward the
> city, dramatic sky, cinematic, photoreal, no gore.

**Shot 9b: Hagia Sophia, the held shot**
> The great dome of Hagia Sophia in Constantinople seen from outside at sunrise, a vast domed
> Byzantine church of stone and brick, without minarets. Smoke drifts across the sky. Very slow
> push-in toward the dome, golden light breaking through the clouds, silent and solemn, cinematic,
> photoreal.

**Shot 12: Mosi-oa-Tunya (Victoria Falls)**
> Aerial shot over a wide African river that suddenly drops into a deep, narrow gorge: a mile-wide
> curtain of falling water. A huge pillar of white mist rises into the sunlit sky, a rainbow in the
> spray, green forest around. Slow drone push toward the falls, cinematic, photoreal.

## What I build in 3D

- **Shot 1 and the finale:** the satellite globe from space, the cloud dive onto Jerusalem, and in the
  outro every route of the film glowing at once (our map engine).
- **Shot 10 (Into the Atlantic):** Jonah's ocean and ship (`jonah/src/storm`), calm swell at sunrise, the
  ship re-rigged as a caravel (lateen and square sails, a high stern), spray at the bow.
- **Shot 11 (The crossing):** the same ocean at night, a dark hull passing slowly, a single lantern,
  no figures.

## What it adds

- Length: about 10:50 with the three held breaths (from about 10:40).
- Your work: record the 4 takes of `SCRIPT-v2.md`, generate 9 Veo clips (10 with 9a and 9b), and the
  4 Google Flow Music cues.
- My work: the 3D shots, then the build, chapter by chapter, with a half-res preview of each.

## Review of the delivered clips (Dec 2 2026)

All 10 clips: 1920×1080, 24 fps, 7.85 s, in `public/footage/`.

| Clip | Verdict |
| --- | --- |
| 02 Pentecost | ✅ believers from behind, the wind, flames resting above each (Acts 2:2–3) |
| 03 Paul's ship | ✅ prisoner chained, seen from behind, soldiers; the rope-ladder rigging (ratlines) is later than Roman ships: a small anachronism, accepted |
| 04 Perpetua | ✅ |
| 05 Nicaea | ❌ Renaissance-style domes and a minaret-like tower in AD 325, in the middle of the skyline (can't be cropped): **regenerate** |
| 06 Danube | ✅ |
| 07 Patrick | ✅ |
| 08 Xi'an Stele | ✅ the cross above the lotus and clouds, as on the real stele |
| 09a Constantinople | ❌ Hagia Sophia with minarets and other mosques on the skyline: wrong for 1453 (minarets came after the conquest), next to the dome (can't be cropped): **regenerate** |
| 09b Hagia Sophia | ✅ with a 1.4× crop: its minarets stand only at the frame edges |
| 12 Mosi-oa-Tunya | ✅ |

### Regenerate: shot 5, Nicaea (stricter prompt)
> Dawn over a calm lake in Asia Minor in late antiquity, the year 325. On its shore, a walled Roman city:
> stone walls with square towers, red clay-tiled roofs, colonnaded streets, a large rectangular Roman
> basilica with a low pitched tiled roof. Along the roads and in small wooden boats on the lake, lines of
> travellers in long robes arrive toward the city gate. Slow aerial drone shot gliding toward the city,
> mist on the water, soft golden light, cinematic, photoreal. No domes, no minarets, no tall thin towers,
> no bell towers, no spires, no mosques, no Renaissance buildings, no text.

### Regenerate: shot 9a, Constantinople's walls (stricter prompt)
> Dawn, 1453. The immense Theodosian land walls of Constantinople: an outer and an inner wall of stone and
> red brick bands with square towers, a moat in front, stretching into the distance. Smoke from cannon
> fire drifts in front of the walls. Far beyond, over the red-tiled roofs of the city, one great shallow
> dome of a Byzantine church catches the first sunlight. Slow aerial shot moving along the walls, dramatic
> sky, cinematic, photoreal. No minarets anywhere, no mosques, no tall thin towers, no pencil-shaped
> towers, no crescents, no people in close-up, no gore, no text.

If Veo still adds minarets: generate the walls alone (no city or dome in frame); 09b already holds the
dome for the "within days, it was a mosque" moment.
