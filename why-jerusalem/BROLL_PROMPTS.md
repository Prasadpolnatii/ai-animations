# Why Jerusalem? — B-roll prompts

These are 16 cinematic inserts for the biggest moments. Generate them in any tool you like (Midjourney, Flux, Nano Banana, Kling, Runway, Veo, Higgsfield…).

## Where the files go

Save each result as `public/broll/<ID>.<ext>`, for example `public/broll/br_c5_torches.mp4`. Then run:

```bash
node scripts/scan_broll.mjs   # updates src/data/broll.json
```

- **Video** (`.mp4` / `.mov` / `.webm`) is used as is. It is muted, and a clip shorter than its slot is slowed down, never below 0.6×.
- **Still image** (`.jpg` / `.png` / `.webp`) gets a slow camera push-in with a little drift.
- **Missing file**: the existing map, painting or 3D shot plays instead. You can add clips one at a time.

Every insert is colour-graded on top so it matches the paper/film look of the episode. Don't worry about grading.

## Specs (all clips)

- **Aspect:** 16:9.
  - Images: at least 1920×1080; 2K+ is better.
  - Video: 1080p, 5 s is enough (8 s ideal).
- **No faces of Jesus**: show him from behind, as a silhouette, his hands, or out of frame. Other people may have faces, but keep them small, in shadow or out of focus.
- **No text**: no captions, no watermarks, no logos.
- **Video only:** slow, deliberate camera moves. Avoid fast cuts or morphing.

## Style lock

Paste this at the start of every image prompt so all 16 shots look like one film:

> Cinematic historical documentary still, first-century Roman Judea, shot on 35mm film, anamorphic lens, natural light, muted earthy palette (ochre, limestone white, olive, terracotta), soft haze, fine film grain, shallow depth of field, historically accurate clothing and architecture, photorealistic, 16:9

**Negative prompt** (where your tool supports one):

> text, letters, watermark, logo, modern objects, electric light, plastic, sunglasses, modern buildings, cartoon, anime, CGI look, oversaturated, halo, clear face of Jesus, deformed hands, extra fingers, medieval armour, Hollywood gladiator costume

## Historical accuracy (so it doesn't look like a costume party)

- **Soldiers in Judea were auxiliaries.** Give them mail shirts (lorica hamata), oval or flat shields, short spears, and bronze or iron helmets. Use mostly dull red-brown or undyed tunics.
  - Avoid the shiny segmented "movie legionary" armour and avoid capes.
- **Jerusalem:**
  - pale limestone everywhere, flat roofs, narrow stepped streets
  - Herod's Temple: white stone with gold trim, on a huge rectangular platform with colonnades
- **People:** wool and linen tunics and mantles in natural dyes; headcloths; leather sandals.
- **Light:**
  - oil lamps (small clay lamps) and wooden pitch torches
  - no candles in holders, no lanterns with glass

---

## Shot list

Priority **A** clips are the ones that matter most. If you only make a few, make these.

### C1 — A Powder Keg

**br_c1_standards** · Priority B · plays on *c1_18* "sent troops into the city carrying images of the emperor"

- **Image:**
  > Night, a column of Roman auxiliary soldiers marching through a stone city gate of pale limestone, lit by pitch torches, carrying tall military standards topped with round bronze medallion portraits of the emperor, eagle finial, smoke and dust in the torchlight, low angle from the street, soldiers' faces in shadow, ominous mood
- **Motion:**
  > slow dolly backward as the column marches toward camera, torches flicker, standards sway gently

**br_c1_temple_build** · Priority A · plays on *c1_09/c1_10* "his masterpiece… a building site for decades"

- **Image:**
  > Enormous construction site of Herod's Temple in Jerusalem, golden hour, gigantic rectangular limestone blocks being lowered by wooden treadwheel cranes with ropes, hundreds of workers in tunics, scaffolding, dust in sunbeams, a partly finished white and gold temple facade rising behind, epic wide shot
- **Motion:**
  > slow crane up revealing the scale of the platform, workers moving, dust drifting through sunbeams

### C2 — The Man from Galilee

**br_c2_nets** · Priority A · plays on *c2_07* "Fishermen. Simon Peter and his brother Andrew"

- **Image:**
  > Dawn on the Sea of Galilee, mist over calm water, a small wooden first-century fishing boat about eight meters long, two fishermen in simple tunics casting a circular net into the water, backlit by the rising sun so they are silhouettes, green hills on the far shore
- **Motion:**
  > the net opens in the air and lands on the water in slow motion, boat rocks gently, mist drifts

### C3 — The Road South

**br_c3_pilgrims** · Priority A · plays on *c3_10* "this road would have been full of families, singing as they climbed"

- **Image:**
  > A long caravan of Jewish pilgrim families climbing a winding dirt road through the barren Judean desert hills, late afternoon golden light, donkeys carrying bundles, children walking beside parents, men in mantles and headcloths, dust kicked up, vast scale, wide telephoto shot
- **Motion:**
  > slow lateral tracking shot along the procession, dust rising, heat shimmer on the hills

### C4 — Passover

**br_c4_camps** · Priority B · plays on *c4_05* "Pilgrims camped on the hillsides all around it"

- **Image:**
  > Dusk, hillsides outside the walls of ancient Jerusalem covered with hundreds of small goat-hair tents and campfires, smoke rising, families cooking, the city's limestone walls and the white and gold Temple glowing in the distance, blue hour sky with first stars
- **Motion:**
  > slow push-in over the camps toward the city, campfire smoke drifting, flames flickering

**br_c4_rooftop_guard** · Priority A · plays on *c4_08* "Roman soldiers standing on the roofs of the porticoes… watching the crowds"

- **Image:**
  > Over-the-shoulder shot from behind a Roman auxiliary soldier in a mail shirt and iron helmet standing on the flat roof of a stone colonnade, spear in hand, looking down at a vast packed temple courtyard full of pilgrims, harsh midday sun, his silhouette in the foreground, the crowd tiny below
- **Motion:**
  > slow push past the soldier's shoulder toward the crowd below, his cloak and spear pennant stirring in wind

**br_c4_palms** · Priority A · plays on *c4_11* "The crowds wave branches and shout Hosanna"

- **Image:**
  > A joyful crowd lining a dusty road down the Mount of Olives, waving palm branches overhead, cloaks spread on the ground, seen from behind a man riding a small donkey (we see only his back and shoulders, simple mantle), ancient Jerusalem's walls ahead, warm morning light, palm fronds in the foreground out of focus
- **Motion:**
  > camera follows slowly behind the rider, palm branches wave, petals and dust in the air

**br_c4_cavalry** · Priority B · plays on *c4_12* "Pilate, arriving from the west, with cavalry and soldiers"

- **Image:**
  > A column of Roman cavalry and infantry with standards approaching Jerusalem from the west along a dusty road at sunset, horses kicking up dust, backlit gold light, the city walls on the hill ahead, imperial and menacing, wide low angle
- **Motion:**
  > horses trot toward camera in slow motion, dust clouds glowing in the backlight

**br_c4_tables** · Priority A · plays on *c4_14* "Jesus overturns their tables"

- **Image:**
  > Close-up action: a wooden money-changer's table tipping over on a stone pavement, a cascade of bronze and silver coins flying through the air, doves bursting out of overturned wicker cages, merchants' hands reaching, motion blur, hard sunlight, dramatic freeze-frame moment
- **Motion:**
  > ultra slow motion of coins scattering and bouncing on the stones, doves flapping up out of frame

### C5 — The Longest Night

**br_c5_bread** · Priority A · plays on *c5_04* "he breaks bread, and shares a cup of wine"

- **Image:**
  > Extreme close-up of a man's hands breaking a round flatbread over a low wooden table, a simple clay cup of dark wine beside it, small clay oil lamps glowing warm, other hands resting in soft focus around the table, deep shadows, intimate Rembrandt lighting, no faces
- **Motion:**
  > the bread slowly tears in two, crumbs fall, lamp flames flicker; very slow push-in

**br_c5_torches** · Priority A · plays on *c5_09* "Then, torches through the trees"

- **Image:**
  > Night in an ancient olive grove with gnarled twisted trunks, a group of men with flaming pitch torches, clubs and swords approaching between the trees, seen from a low hidden vantage behind a tree trunk, torch glow on the leaves, deep blue moonlight, smoke, tense thriller mood, faces in shadow
- **Motion:**
  > torches advance through the trees toward camera, flames flicker, shadows sweep across the trunks, slight handheld feel

**br_c5_fire** · Priority A · plays on *c5_13* "Peter waits by a fire… a rooster crows"

- **Image:**
  > Night courtyard of a stone house, a small charcoal fire in the center, a man in a hooded mantle crouching to warm his hands, face hidden in shadow, servants' silhouettes standing around, sparks rising, cold blue night against orange firelight, a rooster perched on a wall edge in the background silhouette
- **Motion:**
  > sparks drift up, the man's hands tremble near the flames, slow rack focus to the rooster on the wall as dawn light begins

### C6 — Golgotha

**br_c6_beam** · Priority A · plays on *c6_03* "the soldiers force a passerby to carry it. Simon of Cyrene"

- **Image:**
  > A strong North African man in a traveller's tunic carrying a heavy rough-hewn wooden crossbeam on his shoulder up a narrow stone street outside a city gate, seen from behind and slightly to the side, Roman auxiliary soldiers escorting, onlookers along the walls, dust, harsh morning light, solemn
- **Motion:**
  > slow following shot behind him, his steps heavy, dust rising from the stones

**br_c6_stone** · Priority A · plays on *c6_14* "A stone is rolled across the entrance"

- **Image:**
  > A large round rolling stone being pushed across the entrance of a tomb cut into a limestone rock face, in a garden with olive trees, last red light of sunset, dust falling from the stone track, the dark doorway half covered, quiet and final
- **Motion:**
  > the stone slowly rolls across and seals the doorway, dust falls, light fades

### C7 — Why Jerusalem?

**br_c7_empty** · Priority A · plays on *c7_01* "women went to the tomb at dawn, and found it empty"

- **Image:**
  > Inside a rock-cut first-century tomb at dawn, the round stone rolled aside, golden sunlight pouring through the low doorway onto an empty stone burial bench with folded linen cloths, dust motes floating in the light beam, serene, awe
- **Motion:**
  > slow push toward the empty bench as the light beam widens and brightens

**br_c7_ship** · Priority B · plays on *c7_05* "along Roman roads and sea lanes"

- **Image:**
  > A Roman merchant ship with a single large square sail and curved stern sailing across the open Mediterranean at sunrise, gentle waves, coastline of hills on the horizon, golden haze, wide aerial-style shot
- **Motion:**
  > slow aerial orbit around the ship as the sail fills with wind, waves sparkle

---

## Quick checklist

| ID | Priority | Chapter beat | Day/Night |
|---|---|---|---|
| br_c1_standards | B | c1_18 | night |
| br_c1_temple_build | A | c1_09 | golden hour |
| br_c2_nets | A | c2_07 | dawn |
| br_c3_pilgrims | A | c3_10 | afternoon |
| br_c4_camps | B | c4_05 | dusk |
| br_c4_rooftop_guard | A | c4_08 | midday |
| br_c4_palms | A | c4_11 | morning |
| br_c4_cavalry | B | c4_12 | sunset |
| br_c4_tables | A | c4_14 | midday |
| br_c5_bread | A | c5_04 | lamplight |
| br_c5_torches | A | c5_09 | night |
| br_c5_fire | A | c5_13 | night→dawn |
| br_c6_beam | A | c6_03 | morning |
| br_c6_stone | A | c6_14 | sunset |
| br_c7_empty | A | c7_01 | dawn |
| br_c7_ship | B | c7_05 | sunrise |

That's 12 × A and 4 × B. If your tool animates images, generate the still first, then feed it to image-to-video with the Motion line. You'll get much better consistency than text-to-video.
