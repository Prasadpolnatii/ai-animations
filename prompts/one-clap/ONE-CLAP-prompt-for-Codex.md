# ONE CLAP: the complete film, from the first idea to the 4K file

**For Codex. Read this file from the first line to the last before you write any code.** It is the whole order: story, facts, exact words, every shot with camera numbers, every set with measurements, voice, music, titles, checks, texts, and three tested pieces of code. Do not invent another film. Do not shorten it. Where this file gives a number, use the number; change it only after you have seen the picture and can say what is better now.

| | |
| --- | --- |
| Working title | ONE CLAP |
| Subject | Golconda Fort, India, 1687. **Pure history. No Bible, no religion, no prayer, no religious signs anywhere, neither in picture nor in text.** |
| Feeling | An S. S. Rajamouli film: huge, clear, emotional; one simple idea per shot, set-up and pay-off, one man against an army |
| Length | about 80 seconds, 9:16, 30 pictures a second, 1080 x 1920 preview, then 2160 x 3840 |
| Channel | @CalledtoServe (watermark bottom right) |
| New folder | `one-clap/` |
| Made from | a copy of `on-the-wall/` (the newest engine: real hands, faces, clothes, brick, metal, a voice with a casting) |

## 0. Before anything else

1. Is the folder `on-the-wall/` in this repository? **If not, stop and tell the user: "Please put the folder on-the-wall into the repository, this film is built from it."** Do not start with another engine and do not write one.
2. `AGENTS.md` describes the channel's films about the Bible. **This film is an exception: pure history.** Everything in `AGENTS.md` about work, voice, titles, sound and rendering is valid; everything about the Bible is not. If a rule there contradicts this file, this file wins.
3. Read `AGENTS.md`, `on-the-wall/README.md`, then `lens/kit.h`, `lens/matter.h`, `lens/hall.h`, `lens/shots.h`, `src/Words.tsx`, `audio/cast.py`, `audio/narrate.py`, `audio/score.py`, `audio/soundtrack.py`.
4. Copy the engine under the new name with the tool of this repository, `bash tools/new_film.sh one-clap on-the-wall`, and clear the old voice and captions (chapter 17). When the new film stands, delete the old sets it does not use.
5. Put the three tested files from the end of this document into `one-clap/lens/` and draw the four test pictures of gate G1. When they look like the references, the hard half of the film is already standing.

## 1. What went wrong last time, and what you do instead

The film "Soundings" was not good enough. These are the reasons, seen in its pictures and in its code. Every one of them has a rule here and a check.

| In "Soundings" | Why it failed | In this film |
| --- | --- | --- |
| A new little engine of 539 lines instead of the one in the repository | plastic water, a hull like bent cardboard, sails like corrugated iron, anchors made of pipes, no real light | **You may not write a renderer.** Only new sets (`struct X : Set`) for the existing one |
| Ten seconds of a flat instrument on black at the start | nobody knows what it is, nothing happens, thumbs move on | first picture: the viewer's **own two hands** in a real place; at 0.6 s they clap; at 0.7 s the camera flies |
| 276 people in the story and not one in the picture | no feeling | a person, a hand, an eye or an animal at least every 8 seconds |
| The object always in the middle, the camera always circling slowly | every shot looks like the one before | no two neighbouring shots with the same size, height and movement (table in chapter 6) |
| Everything blue on black | no colour script, no time of day | six different lights, chapter 7 |
| A glowing line crawling over a dark map | the user has said it twice: that is boring | the map is a **royal jewel of chased gold**; diamonds jump out of their settings and roll away |
| Every sentence written as the same two-line title in the same place | when everything is loud, nothing is | four chapter titles ONE ..., a few number titles, the rest are captions |
| Titles in Oswald | not the channel's face | Montserrat 900, white and gold, as in `on-the-wall/src/Words.tsx` |
| Twenty single sentences, each recorded alone and set one after the other | sounds read from a list, cut piece by piece | passages of two or three sentences, 30 takes of each, the calmest clear one chosen (chapter 5) |
| Planks floating in the air, sails with holes, a wall of identical waves | nobody had looked at the picture with a hard eye | gates with pictures and a score sheet (chapter 12). **Numbers passed there too. Numbers are not enough.** |

## 2. The story in one line

**One clap could wake this fort. One dog saved it. One traitor sold it. One man would not give it up.**

Every chapter begins with the word ONE. The viewer starts to count and stays for the next one.

### The film language: how Rajamouli would tell it

1. **Set-up and pay-off.** Nothing is only decoration. What is shown early comes back when it hurts:

| Shown early | Comes back |
| --- | --- |
| the clap that wakes the fort (S1) | the night when nobody claps: the same place, the same camera, empty and silent (S10) |
| iron spikes on the gate (S2, half a second in passing) | the gate that no elephant could push is opened from inside, with two fingers (S10) |
| the dots of the gold on the map (S5) | they become the 100,000 soldiers |
| the diamond on the scales (S9) | it sits on the finger that draws the bolt (S10) |
| the dog's collar of gold: loyalty is paid honestly (S7) | the officer's ring: loyalty is sold (S10) |
| two open hands (S1) | the hero's hand in the sand opens: he lives (S14) |

2. **First the place, then the fight.** Before anything happens the viewer knows: gate, dome, hill, pavilion. The first ride shows all of it in three seconds.
3. **Feeling before action.** Two seconds of an eye, then the horse.
4. **Slow, stop, explode.** The biggest moment is not fast: time stands still (S13).
5. **One against many, always readable.** The hero is the only warm, lit, moving figure; the army is one dark mass with points of fire.
6. **Every shot can be drawn as a sketch with five lines.** If you cannot draw it, it is not clear enough.
7. **Earth, water, fire, metal play along.** Water beats gunpowder. Gold beats iron.

## 3. The facts, how sure they are, and how we say them

Main source: T. W. Haig, *Historic Landmarks of the Deccan* (1907), chapter 11, https://en.wikisource.org/wiki/Historic_Landmarks_of_the_Deccan/Chapter_11 (public domain; it follows the chronicler Khafi Khan). Also https://en.wikipedia.org/wiki/Siege_of_Golconda , https://en.wikipedia.org/wiki/Golconda , https://en.wikipedia.org/wiki/Golconda_diamonds . All quotations below were compared with these pages on 27 December 2026.

| What we tell | What the source says | How sure |
| --- | --- | --- |
| A clap under the dome of the gate is heard at the pavilion on the hill, almost a kilometre away; it served as a warning | repeated by India's tourism office and Wikipedia ("almost a kilometre"); **no measured study found** | well known, visitors try it every day; that it was used as an alarm is tradition. Say so in the description |
| The world's most famous diamonds came from the mines of this kingdom | Koh-i-Noor, Hope and Regent are all called Golconda diamonds; the mine of Kollur lies on the river Krishna | good for Hope and Regent; for the Koh-i-Noor it is the usual opinion, not proven |
| 1687: the Mughal emperor Aurangzeb besieges the fort, about 100 siege guns, about 100,000 men | "50,000 infantry, a likely equal number of cavalry, and around 100 siege guns"; 28 January to 22 September 1687 | good; the number of men is an estimate |
| One night they climb the wall; a stray dog barks; the king rewards it | "a dog, which was wandering round the rampart ... began to bark"; it "received a collar of gold, a jewelled chain, and a coat of cloth-of-gold, and was kept always in the royal presence" | told by the chronicle |
| They dig tunnels and fill them with gunpowder; the defenders steal powder and pour in water; it blows up the wrong way | "abstracted from one mine both match and powder, and damaged the charges of the other two mines with water"; the mine "exploded in the wrong direction, killing over a thousand of the imperial troops" | told by the chronicle |
| After eight months an officer lets them in through a small door at night | Abdullah Khan Pani "had already been won over"; the wicket gate was left almost unguarded. Another account names Sarandaz Khan A second book, S. Lane-Poole, *Aurangzib* (1893), chapter 11, says "money and promises at last won the day"; the officer "had charge of a postern gate, and admitted the enemy" (https://www.ibiblio.org/britishraj/LanePooleAurangzib/chapter11.html) | the treason and the bribe are certain, the name is not: **we name nobody** and say "one officer" |
| One man: no time for armour, a sword in one hand, a shield in the other, a horse without a saddle, twelve men with him | "a naked sword in one hand and a shield in the other", "mounted a bare-backed horse", followers "no more than twelve" | told by the chronicle. His name: Abdur Razzaq Lari |
| Found in the morning under a palm, nearly seventy wounds, alive | "under a cocoanut palm"; two surgeons, "a European and a Hindu", "counted in his body nearly seventy wounds" | told by the chronicle |
| The emperor honours him | "if Abul Hasan had had one more servant like Abdur Razzaq, the capture of Golconda would have been a more difficult undertaking" | told by the chronicle; we say it in our own words, not as a quotation |

**Our picture, not history:** that the clap was missing in the last night; the officer's diamond ring; the scales; the horse in the gate hall; all faces and clothes in detail; the look of the hall in 1687; the fight at the place of the clap. Write this into the README and the description.

**Fairness.** This is a story about loyalty and betrayal, not about peoples or faiths. The emperor is shown from behind, with dignity. No side is ugly. No blood, no bodies, no open wounds.

## 4. The narration: these words, exactly

About 195 words. Rests are in brackets, in seconds; they are the minimum, his own rest counts if it is longer.

```
A1  One clap at this gate, and a guard hears it on top of that hill. [.35] Almost a kilometre away. [.90]
B1  This is Golconda, in India. [.45] Some of the world's most famous diamonds came from its mines. [1.60: three stones roll away]
C1  In sixteen eighty-seven, an emperor came to take it. [.45] A hundred guns. [.35] A hundred thousand men. [.95: the gun fires]
D1  One night, they climbed the wall. [.60] One stray dog barked. [.75: torches light up round the fort] The king gave it a collar of gold. [.70]
E1  They packed gunpowder under the wall. [.45] The defenders crept in, with water. [.60] It blew up the wrong way. [.90]
F1  After eight months, the wall still stood. [.60] So the emperor stopped using iron. [.50] He used gold. [.80]
G1  One officer opened one small door. [.60] And that night, nobody clapped. [1.60: complete silence]
H1  One man woke up. [.60] No armour. [.40] A sword, a shield, a horse without a saddle. [.70]
H2  Twelve men followed him. [.50] An army stood in front of him. [3.60: time stands still]
I1  In the morning, they found him under a palm tree. [.55] Nearly seventy wounds. [.70] And he was alive. [.80]
J1  The emperor sent him two surgeons. [.50] He said, one more man like this, and Golconda would have been much harder to take. [.80]
K1  His name was Abdur Razzaq. [.70]
K2  Please like, share, and subscribe. [.45] And if you ever stand at that gate...            (the film begins again: One clap at this gate ...)
```

Do not add a sentence, do not explain, do not read the titles aloud. If the voice says the name wrongly, write it for the voice as "Abdoor Razzaak" and "Gol-konda"; the caption keeps the right spelling.

## 5. The voice: calm, natural, never stretched

- Always the channel's narrator: Chatterbox 0.1.7, built-in voice, exaggeration 0.55, cfg 0.35. Never another voice.
- **Never stretch, slow down or speed up a recording.** We did it once (1.3 times longer). The user heard it at once: "like 0.5x". Only the rests between sentences may become longer.
- The model hurries when a passage is long: above thirty words it speaks 20 letters a second inside the sentences; good films have 13 to 16. So a passage is at most three short sentences, as in chapter 4.
- Casting: put the passages and 30 seeds into `audio/casting.json`, copy `.github/voice.example.json` to `.github/voice.json` (`"film": "one-clap"`) and push it: GitHub's computers speak each passage 30 times (workflow "Cast the voice", about ten minutes; the takes come back in the release `voice-RUN`). Choose with these limits: every word understood, 13 to 16.5 letters a second inside the sentences, naturalness (UTMOS, `checks/natural.py`) at least 4.35, and **he really stops where a sentence ends** (level between two sentences at least 8 dB under his speech). Neighbouring takes should be close in pitch (within about 25 Hz).
- `audio/narrate.py` joins the chosen takes in the spectrogram with real quiet between them. Afterwards every sentence must be equally loud (within 1.5 dB).
- Send the user the voice with music early, before you draw the film. The voice is what the user judges first.

**The voice leads everything, and there are two clocks.** Understand this before you write a camera:

- The *stage* is the clock on which you direct. It is the column "About" of the table below. Write it once into `STAGE` in `audio/score.py` and do not touch it again: `STAGE = dict(open=0, clap=.60, guard=3.21, jewel=6.2, camp=11.0, shot=15.5, night=18.0, tunnel=25.0, months=31.5, door=38.0, wake=43.5, ride=48.5, still=53.0, dawn=57.0, emperor=64.0, today=72.0, end=80.0)`. Every camera, light and effect in `lens/` uses it: `at("night")`, `t - at("night")`.
- The *film* runs at the speed of the narrator. `score.py` finds the word each scene belongs to and puts the scene on the nearest half beat ("marks"). `lens/kit.h` and `audio/clock.py` lead from one clock to the other by themselves, without a jump in speed.
- Rewrite the body of `main()` in `score.py` for the passages A to K. The words that call the scenes: `jewel` "This is", `camp` "In sixteen", `night` "One night", `tunnel` "They packed", `months` "After eight", `door` "One officer", `wake` "One man", `ride` "Twelve", `still` 0.4 s after "front of him", `dawn` "In the morning", `emperor` "The emperor sent", `today` "His name". `shot` comes 0.35 s after "thousand men". Between `clap` and `guard` there must be exactly 2.61 seconds of film: the speed of sound cannot be hurried.
- `score.py` prints how much faster or slower the stage runs in each scene. Keep it between 0.8 and 1.25. If a scene is outside, change a rest in the voice or the time on the stage, not the speed of the voice.
- Titles and captions belong to words (`score.said`), never to fixed seconds. The film is a whole number of beats long, and its end is its beginning.

## 6. The shots

Times are targets; the real ones come from the voice. Marks are the names in `src/score.json`.

| # | About | Mark | Picture | Size | Camera | Transition out |
| --- | --- | --- | --- | --- | --- | --- |
| S1 | 0.0 | `open` | your own two hands open under the dome, the hill framed by arches | close, first person | almost still, 5 cm forward | the clap |
| S2 | 0.6 | `clap` | **the camera is the sound**: arches, hill, walls, rocks, up to the pavilion | flight, very fast | 894 m in 2.61 s: 342.5 m a second, the true speed of sound | arrives at an ear |
| S3 | 3.2 | `guard` | a guard turns his head; a small diamond in his turban flashes | close | stops dead, then slowly in | into the diamond |
| S4 | 6.2 | `jewel` | inside a diamond, out of it: the Deccan as a royal jewel | macro to total | rises 11 metres | the dots of the gold |
| S5 | 11.0 | `camp` | the dots of the gold become an army at dawn, 100 guns | total from above, then low | falls out of the sky, lands behind a gun | into the barrel |
| S6 | 15.5 | `shot` | on the cannonball: flight, impact, dust. The wall stands | flight | 1.2 m behind the ball | dust becomes night mist |
| S7 | 18.0 | `night` | ladders, straight down; over the edge: nose to nose with the dog; its bark lights every torch round the fort | dizzying, then close, then total | climbs head first; whips; cranes up | a torch flame |
| S8 | 25.0 | `tunnel` | the earth cut open: powder, water, the running spark; the blast goes back into the camp | cross-section, sideways | follows the spark, is thrown back | thrown into the sky |
| S9 | 31.5 | `months` | eight months in three seconds: sun and shadows sweep round the fort, rain, flood; then scales: iron against gold | total from high above, then macro | locked, then in | gold coin fills the frame |
| S10 | 38.0 | `door` | a ringed hand draws a bolt; a line of moonlight crosses the floor under the dome; nobody is there to clap | macro, then the exact frame of S1 | still | black boots cover the light |
| S11 | 43.5 | `wake` | an eye opens; a hand takes a sword; the armour stays on its stand | macro | three beats, three details | the blade sweeps the frame |
| S12 | 48.5 | `ride` | bare-backed gallop down to the gate, twelve shadows behind, a gate full of torches in front | low and wide, from behind | runs with the hooves | leap |
| S13 | 53.0 | `still` | **time stands still**: one man in the middle of the hall, sparks, arrows, splinters hang in the air | spiral | once round him, 300 degrees in 3.4 s | a spark becomes the morning sun |
| S14 | 57.0 | `dawn` | a coconut palm, a horse standing guard, a hand in the sand: the fingers move | quiet, close | slow, on the ground | lamp of the surgeons |
| S15 | 64.0 | `emperor` | the emperor alone before the fort he has won, seen from behind; he bows his head | small figure, huge fort | from his shoulder up into the sky | sky |
| S16 | 72.0 | `today` | the same gate today; LIKE, SHARE, SUBSCRIBE cut into the three arches; two hands rise into the picture | backwards flight | the ride of S2, backwards | **the last picture is the first picture** |

### S1 Two hands (0.00 to 0.60)

- Set: `fort.h` (given, tested). Camera `rideCam(t)`: eye at (0, 1.69, -8.50), looking to (0, 13.5, -120), 66 degrees, opening .0035, focus on the hands.
- The hands come from the lower corners, open, 35 cm apart; they meet at exactly 0.60. For two pictures they press (no fingers inside each other: look at true size), then spring 5 cm apart.
- A little dust hangs in the light under the dome and jumps at the clap.
- The hill must be readable in the arch at once: pavilion on top, two rings of walls. Put a pennant on the pavilion.
- Sound: air, one breath, then **the clap: the loudest, driest sound of the first ten seconds.** Music starts with it.
- No text before the clap.

### S2 The ride on the sound (0.60 to 3.21)

- `rideCam`, tested and measured: 894 metres from the palms to the terrace in 2.61 seconds, 342.5 metres a second, as sound does. The last 38 metres are a brake; the camera never passes the guard. If you change the way, change the time with it and measure again. It is a promise of the film.
- What the wave passes must answer: curtains and pennants flap, dust jumps from the ground, birds (12 to 20) burst off the second wall at 1.75 s, a torch flame bends, a grazing goat lifts its head. At least five such answers. Without them it is only a drone flight.
- Pass the open gate leaves with the iron spikes close to the lens (half a second is enough, it is needed later).
- To improve in the given set: more houses and trees between gate and hill, steps cut into the granite, soldiers on the walls (instances of `human` far away, 40 of them), a grass colour that is not one flat brown.
- Title ONE CLAP during the ride.

### S3 The guard (3.21 to 6.20)

- He stands at (0, 118, -890.4) before the pavilion. Camera (1.25, 119.85, -887.7), 34 degrees, depth of field on his eye.
- He has been looking away. When the sound arrives his eyes move first, then the head, 0.35 s, then he lifts his chin toward the gate, far below. His hand goes to the sword.
- Clothes: white cotton coat to the knee, tied at the side, sash in blue and gold, turban in ivory with a small jewelled clasp. Start from `people.h`; the turban is a wound cloth: 7 turns of a flat band 4 cm wide along a tilted ring, the end hanging behind the ear.
- From "Almost a kilometre away" the camera goes into the clasp: a diamond, 9 mm. Its table fills the frame, then we are inside.

### S4 The jewel (6.20 to 11.00)

- Set: `jewel.h` (given, tested; needs the data of `map/build_map.py`, chapter 8). Camera `jewelCam`: starts 7 cm above the largest stone, rises to 11.6 m, sees the coast of the Bay of Bengal, the delta of the Krishna, Golconda (green stone) and the mine of Kollur with three stones.
- On "This is Golconda" the camera is over the green stone; its name appears there. On "diamonds" it is over Kollur.
- In the long rest after "mines" the three stones jump out of their settings one after the other (claws open 0.12 s before), fall with a real bounce, and roll away over the gold, each to the edge of the plate: KOH-I-NOOR, now in London; HOPE, now in Washington; REGENT, now in Paris. Three hits, 0.45 s apart, on the beat. **Three empty settings remain. That is the feeling of the shot.**
- No glowing lines, no pins, no arrows.

### S5 An army of gold dots (11.00 to 15.50)

- The ground of the gold is covered with small chased dots, 3 cm apart. The camera drops toward them. At a height of 35 cm the dots are as large in the picture as tents 5 m apart seen from 58 m. There, within 0.35 s, gold turns into morning earth and every dot into a tent or a man (cross-melt, both grids turned the same way, same spacing: check with a difference picture).
- Set `camp.h`: plain in front of the outer wall. 1,400 tents, 6,000 figures (three poses, eight clothes, instances), 100 guns in a line 180 m before the wall, 24 of them near and finely made; elephants only as grey shapes in the mist far behind; smoke of cooking fires; low sun from the right.
- The camera lands behind the largest gun (length 4.9 m, bronze, mouth formed as a dragon, wheels of 1.5 m) and moves through the wheel spokes to its mouth.
- Titles: 1687, then 100 GUNS, then 100,000 MEN, each on its word.

### S6 On the cannonball (15.50 to 18.00)

- Fire: 3 pictures of light, then the ball (iron, 20 cm, 33 kg) leaves the smoke. Camera 1.2 m behind and 25 cm above it; the ball turns; the wall grows. 0.9 s of flight.
- Impact on the lower third of the frame: a crater two hands deep, chips of granite, a ring of dust. The dust thins: **the wall stands**, full of older scars. At its foot lies a heap of 60 balls. Ours rolls to them and stops.

### S7 One dog (18.00 to 25.00)

- Night. The dust of S6 has become mist; the moon is behind the wall. Height of the wall 14 m, ladders of bamboo 15 m.
- Camera head first: starts 2 m above the ground, 60 cm from the stones, looks **straight down**, climbs backwards to 15.2 m in 2.4 s; below us hands, turbans and faces of six climbers come after us, rung by rung. No word is spoken here.
- Over the edge it turns level: a dog, 1.1 m away, eye to eye, one ear up. Hold 0.5 s in silence. He tilts his head. Then he barks (three times).
- `dogAt()` in `beasts.h` is tested: standing, barking, head thrown up. Add an ear that turns and a tail that stops wagging.
- With the first bark the camera shoots up to 60 m: along the ring of the wall torches light one after the other, running both ways round the fort, until the ring of about two kilometres is closed (2.2 s). **It is the same idea as the clap: a sound wakes a fort.** This is the largest picture of the first half.
- Then one second of calm and a smile: day, a cushion, the same dog in a coat of cloth of gold with a collar of gold, very serious. He yawns.
- Titles: ONE DOG on "One stray dog"; A COLLAR OF GOLD.

### S8 The wrong way (25.00 to 31.50)

- Set `tunnel.h`: the earth is cut open like a cake (see the cut hill in `armageddon/lens/hill.h`). Ground at y = 0, wall from x = -3 to 3 with its foundation down to -2.5. From the right (the camp, x = 40) a gallery 1.5 m high leads at y = -4.2 to a chamber of 4 x 2 m under the wall: forty kegs and sacks of powder. From the left a second, smaller hole breaks through the chamber's wall: an oil lamp, two men, skins of water.
- "They packed gunpowder": the last keg is set down. "The defenders crept in, with water": the wall of earth crumbles, a hand, a lamp, then water pours; the powder turns dark and shines; water runs down the gallery for eight metres.
- The spark: from x = 40 a flame eats its way along the match cord, 6 m a second, the camera beside it, very close. It reaches the wet powder and hisses out. A second of nothing. **Then the dry powder near the camp explodes to the right.** Light fills the gallery and rushes toward the camp, the camera is caught and thrown back out of the shaft and into the air, with it earth, planks and the flags of the tents.
- No people are hit in the picture. Above us, on the wall, small heads look over the edge.
- Title THE WRONG WAY exactly on the blast.

### S9 Eight months, and gold (31.50 to 38.00)

- We are where the blast has thrown us: 260 m above the plain, looking down on fort and camp. The camera stands still, time runs: five days in 2.6 s, the shadows of walls and tents sweep round like hands of a clock; the green turns yellow; rain falls in curtains; the river floods the lower tents; the tents grow fewer. **The wall does not change.**
- Then a pair of scales, `balance()` in `on-the-wall/lens/hall.h`: in one pan iron balls. The other pan is empty. A hand with a wide sleeve lays down one gold coin, another, then one diamond. The iron goes up.
- Title 8 MONTHS on its words; GOLD on the last word, when the diamond touches the pan.

### S10 One traitor (38.00 to 43.50)

- Macro: the same diamond, now in a ring, on the hand that draws the bolt of the small door in the great gate. The iron spikes stand all round it. The door is .75 x 1.65 m; the bolt 60 cm, it needs only two fingers.
- Then **the exact camera of S1**, turned round to look from under the dome toward the gate: a thin line of moonlight opens on the stone floor, grows, and reaches the very spot where the two hands clapped. The spot is empty.
- "And that night, nobody clapped." At the word "nobody" **everything stops: music, air, crickets. 1.6 seconds of digital silence with only one drop of water.** Nothing in the film is as loud as this silence.
- Shadows of heads and spears slide into the light on the floor, without a sound, until the floor is black.
- Title ONE TRAITOR on "One officer". No title during the silence.

### S11 One man wakes (43.50 to 48.50)

- An eye, closed; torchlight runs over the lid; it opens; in the pupil small fires (the eye of `on-the-wall`, `eyeOfKing`, shows how).
- Three details on three drum hits: armour on its stand, passed by; a hand closes round the grip of a curved sword, the blade leaves the wall hook and catches the light; the other arm slips into the straps of a round shield.
- Then the horse's neck, a bare back, a hand in the mane; he swings up and is out of the frame.
- He: about 45, beard dark with some grey, hair loose from sleep, white cotton shirt open at the collar, no turban. He is the only one in white this night.

### S12 The ride (48.50 to 53.00)

- He gallops down the way to the gate hall. Camera 40 cm above the ground beside the hooves, then rises behind him to 1.4 m, 7 m back, 74 degrees, so that the hall in front looks enormous and he small.
- `horseAt()` in `beasts.h` is tested: one stride is `gait` 0 to 1, about 0.5 s. Make mane and tail as threads (see hair in `face.h`), 1,500 and 900 strands, streaming back. Dust, sparks from the hooves on stone.
- On "Twelve men followed him": twelve dark shapes come into the edges of the picture. On "An army": the gate hall is full: 200 torches, spears, helmets, one dark mass, 60 m away.
- He does not slow down. He lifts the sword. The horse leaves the ground.

### S13 Time stands still (53.00 to 57.00)

- In the middle of the jump everything freezes. We are in the gate hall, at the place of the clap. The horse, front legs up; he in white, sword behind him; round him, 2.2 to 6 m away, fourteen soldiers in fourteen different clear poses falling back, leaping, shielding; in the air: 11 arrows, splinters of a shield, a helmet, 400 sparks, drops of sweat, the flames of the torches like glass.
- Camera: one spiral, 300 degrees in 3.4 s, radius 5.2 to 3.0 m, height 0.8 to 2.1 m, easing out in front of his face. His eyes are the only thing in the world that moves: they look past us, at the gate.
- Nobody is being hit. It is the moment before.
- Sound: one low tone, one heartbeat every 0.8 s, far away one clap, as in a dream.
- Title ONE MAN, set **in the air behind him** (drawn in the world, hidden by his shoulder).
- At the end one spark in front of the lens grows, turns white: the sun.

### S14 Dawn (57.00 to 64.00)

- A garden near the citadel. The shadow of a coconut palm on sand. The horse stands with lowered head and breathes; it has not left him.
- Only his hand, open on the sand, beside it the sword; the sleeve is torn; **no blood, no wound, no face.** "Nearly seventy wounds": the camera passes his shield: we count the cuts in it instead.
- On "And he was alive" the little finger moves, then the hand closes round some sand. The horse's ear turns.
- Titles: 70 WOUNDS, then ALIVE.

### S15 The emperor (64.00 to 72.00)

- "The emperor sent him two surgeons": a lamp is set down, two pairs of hands of two different skin colours unroll white linen.
- Then the emperor from behind, a small man of 1.68 m in plain white, alone, 60 m before the gate he has won; behind him nobody dares to come near. The camera starts at his shoulder, 50 cm above the ground, and rises to 22 m. The fort lies in the morning sun, its gate open. He bows his head a little. He does not move otherwise.
- Quiet. This is the respect of an enemy; it needs no title.

### S16 Today (72.00 to 80.00)

- "His name was Abdur Razzaq": his name in gold over the sky, sub-line "Golconda, 1687".
- The ride of S2 backwards, slower (6 s): from the sky over the pavilion down the hill and backwards through the arches. Today: no soldiers, grass between the stones, a few visitors far away, a kite in the sky.
- In the undersides of the three arches the words LIKE, SHARE, SUBSCRIBE are cut into the plaster; each comes into view exactly when it is said.
- On "And if you ever stand at that gate" two hands rise into the picture and open. **Picture 0 follows picture N-1 without a visible step** (compare them: mean difference under 2.5 of 255 except for the hands' movement).

## 7. Colour and light

Nothing reddish: skin, brick, gold and evening light stay on the side of honey, never of brick red. Every scene has one main light with a direction; name it before you build the scene.

| Scene | Time | Main light | Colours | Brightness of the picture (mean, 0 to 1) |
| --- | --- | --- | --- | --- |
| S1 to S3 | late morning | sun from the left, 21 degrees high, hard; bright door behind us as fill | honey stone, blue sky, olive green | .32 to .48 |
| S4 | no time | one large warm window, one narrow cool one, dark velvet behind | gold, sea-blue enamel, clear stones | .28 to .42 |
| S5, S6 | dawn | sun from the right, 7 degrees, mist | silver blue shadows, cream light, smoke | .30 to .50 |
| S7 | full moon | moon behind the wall, torches | slate blue and small honey fires; the cushion scene bright and warm | .10 to .22, dog in the coat .40 |
| S8 | under the earth | one oil lamp, one spark, then the blast | umber, wet black, white-gold flash | .10 to .20, blast .85 for four pictures |
| S9 | five days | the sun itself wanders | green, straw, grey rain | .30 to .50 |
| S10 | deep night | one line of moonlight | nearly black, silver | .06 to .14 |
| S11 to S13 | night | torches from below and behind; he is lit, they are not | dark bronze, white shirt | .14 to .26 |
| S14, S15 | first sun | sun flat over the ground through mist | sand, pale gold, soft green | .38 to .55 |
| S16 | today, noon | high clear sun | natural | .40 to .55 |

- Engine: suns 3.5 to 6, exposure 1.0 to 1.35, contrast 1.2 to 1.35, haze .0003 outside by day, up to .01 in mist.
- In every picture something must be clearly brighter than the rest: it has to be the thing the sentence speaks of. Check with a copy of the picture 60 pixels wide.

## 8. The sets, how to build them

All measures in metres, y up. Look at 10 to 15 photographs of the real thing first (Golconda Fort gate, Fateh Darwaza spikes, clapping portico, Bala Hisar baradari, granite boulders of Hyderabad, talwar, dhal shield, matchlock, Mughal jama coat, turban, Indian pariah dog, Marwari horse, kundan jewellery, meenakari enamel). Study them, copy nobody and no photograph.

| File | State | What it is | What you still do |
| --- | --- | --- | --- |
| `fort.h` | **given, tested** | hill 118 m high, 900 m from the gate; hall 21 x 22 m with a dome, four arches that get smaller toward the hill, gate leaves with 27 cm spikes, two ring walls with bastions, 2,600 granite rocks, pavilion of two floors, the clap, `rideCam` | life on the way (S2), finer granite (weathering in dark streaks from above, moss in joints), ribs and plaster lozenges in the dome, carved words for S16, one small door in the right leaf for S10 |
| `jewel.h` | **given, tested** | the Deccan in chased gold and blue enamel, 1 m = 75 km; stones cut by planes (`mughalCut`), settings with claws, rivers of small diamonds | the three stones that jump out and roll, a border of pearls round the plate, names |
| `beasts.h` | **given, tested** | the street dog (`bark`, `up`), the galloping horse (`gait`) | mane and tail as threads, eyelids and moving ears, fur close up, coat and collar for the dog |
| `map/build_map.py` | change three lines | real heights, coasts and rivers | centre `LON0, LAT0, KM = 79.0, 16.0, 75.0`; heights at zoom 8; rivers Krishna, Godavari, Tungabhadra, Bhima, Penner, Cauvery, Wainganga, Indravati, Mahanadi. Natural Earth writes "Godävari" in `name`; the script compares `name_en` too |
| `camp.h` | new | plain, tents, guns, men | tents: single pole, 5 x 5 m, ivory and ochre stripes, ropes, sagging cloth (never a clean pyramid); start from the camp of `one-prayer` |
| `wallnight.h` | new | 40 m of wall, very near, ladders, climbers, ring of torches | stones 90 x 45 cm, edges worn round, joints 8 mm deep, plants in cracks; climbers are `human(...)` with a climbing pose of 8 steps |
| `tunnel.h` | new | the earth cut open | layers: 30 cm soil, 1 m rubble, decomposed granite with stones; props of wood every 1.4 m; kegs 45 cm with hoops; water as a clear skin 4 mm over the ground with `waterSkin` |
| `scales` | exists | `Hall::balance` in `on-the-wall/lens/hall.h` | new weights: iron balls 6 cm, gold coins 2 cm, one stone from `mughalCut` |
| `hero.h` | new | eye, sword, shield, armour stand, the ride, the frozen fight | sword: talwar, blade 78 cm, curved 7 cm, steel with a fine watered pattern, disc pommel; shield: round, 55 cm, black lacquered hide, four bosses, thin gold vine |
| `dawn.h` | new | garden, palm, horse, hand, linen; the emperor before the fort | palm: `City::palm` in `on-the-wall/lens/city.h`; hand: `Arm` in `hand.h` |

**Rules for every object, however small**
- Nothing has a sharp mathematical edge. Bevel or wear every edge (at least 0.3 % of its size).
- Nothing is thinner than it is in life: cloth has a hem, wood has thickness, a sail has a rope in its edge.
- Everything touches the ground: contact shadow, a little dust or grass at its foot. Things that float are the first thing people notice.
- No repetition that can be seen: turn, scale and tint every instance.
- Look at each object alone, from four sides, at 1,000 pixels, before it goes into a set.
- A surface needs three sizes of detail: the shape, the wear, the grain.

## 9. Transitions

No plain cuts and no cross-fades longer than 0.35 s. One thing becomes another:

| From, to | How |
| --- | --- |
| S1, S2 | the clap throws the camera (no cut at all) |
| S3, S4 | into the diamond of the clasp: its table fills the frame, the facets behind it are already those of the big stone |
| S4, S5 | dots of the gold are tents of the army (same grid, same size in the picture) |
| S5, S6 | through the muzzle: the black of the barrel, then light |
| S6, S7 | the dust of the impact turns into mist; day drains out of it |
| S7, S8 | into the flame of the last torch; it is the oil lamp in the tunnel |
| S8, S9 | the blast throws us into the sky; there we stay |
| S9, S10 | the diamond on the scales is the diamond on the finger (same size, same place, same angle) |
| S10, S11 | black of the shadows is the black behind a closed eyelid |
| S11, S12 | the blade sweeps through the frame from left to right and takes the old picture with it |
| S12, S13 | none: time stops inside the movement |
| S13, S14 | one spark in front of the lens becomes the sun |
| S14, S15 | the lamp is set down, its light is the morning on the fort |
| S15, S16 | up into the sky, the clouds change, down again three hundred years later |
| S16, S1 | the loop |

For each of them lay picture N and N+1 beside each other at full size and check place, size and brightness of the object that carries it.

## 10. Titles and captions

Take `src/Words.tsx` of `on-the-wall` as it is: Montserrat 900, one line white, one line gold, written by a finger of light, a thin gold stroke below, small line in Inter 750. Captions: Montserrat 850, 92 px, word by word with the voice, the important word in gold.

- **One text at a time. Never text over text, never over a face, a hand, the dog or the thing the shot is about.**
- Titles are tied to words: `from: D[4] - 0.04` means shortly before word 4 of passage D. When the voice changes, they move by themselves.
- Safe area: nothing important above y = 160, below y = 1,560 or right of x = 960 (buttons of the apps).
- The four chapter titles look the same and stand at the same place (top 190): ONE in white, 150 px; the second word in gold, 230 px.

| Title | With the word | Small line |
| --- | --- | --- |
| ONE / CLAP | from 0.75 s, during the ride | Golconda Fort, Hyderabad, India |
| ALMOST / 1 KM | "Almost" | |
| KOH-I-NOOR, HOPE, REGENT | at the stones, one after the other, when they jump | now in London, now in Washington, now in Paris |
| 1687 | "sixteen" | the Mughal army |
| 100 / GUNS, then 100,000 / MEN | on their words | |
| ONE / DOG | "One stray dog" | |
| A COLLAR / OF GOLD | on its words | from the king |
| THE WRONG / WAY | "the wrong way" | |
| 8 / MONTHS | "eight months" | 28 January to 22 September 1687 |
| GOLD | "gold" | |
| ONE / TRAITOR | "One officer" | |
| ONE / MAN | during S13, in the world behind him | |
| 70 / WOUNDS | "Nearly seventy" | counted by two surgeons |
| ALIVE | "alive" | |
| ABDUR / RAZZAQ | his name | Golconda, 1687 |
| LIKE, SHARE, SUBSCRIBE | cut into the arches | |

Everything else is a caption. During "nobody clapped" only the caption. `node checks/hooks.mjs` must find something new at least every 5 seconds and never two titles at once.

## 11. Music and sound

**The whole score is built on the clap.** Write it new in `audio/soundtrack.py` with the instruments of `audio/orchestra.py`; the structure (one clock, bars that follow the voice, `make_room`, loop `circle()`) stays.

- 96 beats a minute, D, the scale of Keeravani (D E F G A B-flat C-sharp).
- **Rhythm A, played with hands:** in eighths `X . . X . . X .` then `X . X X . . X .`. First only one clap under a dome, then three pairs of hands, then two hundred. Make the clap from three short bursts of noise 9 milliseconds apart, 900 to 3,500 Hz, and give it the dome: six echoes 35 milliseconds apart, getting darker.
- Theme of the fort (low strings, horns): `D3:2 A3:1 Bb3:1 | A3:4 | F3:1.5 G3:.5 A3:1 C#4:1 | D4:4`
- Theme of the one man (a reed alone, later a choir of men without words): `A4:1.5 Bb4:.5 A4:1 G4:1 | F4:1 E4:1 D4:2 | D5:1.5 C#5:.5 Bb4:1 A4:1 | A4:4`

| Shots | Music |
| --- | --- |
| S1, S2 | silence, clap, then drums run with the camera; one long rising string note that ends on the guard's eye |
| S4 | santur and harp, tiny; three metal hits when the stones jump |
| S5, S6 | war drums far away, low brass, rhythm A in the hands of an army; shot; one bar of dust and nothing |
| S7 | plucked strings on tiptoe; the bark; rhythm A jumps from torch to torch; a small smile of the reed for the collar |
| S8 | one held cello, water, the hiss; one full second of nothing; the blast |
| S9 | the theme of the fort, wide, for the first time complete; a coin rings |
| S10 | everything thins out; at "nobody": **digital silence, 1.6 s, one drop of water** |
| S11 | three dry hits |
| S12 | horse's hooves are the rhythm; choir enters; everything grows |
| S13 | cut off in the middle of the loudest bar: one tone, one heart, one clap in a dream |
| S14 | the reed alone, his theme |
| S15 | the theme of the fort with the choir, quiet, noble |
| S16 | rhythm A returns, one pair of hands after the other; last beat is the breath before the first clap |

- The narrator is always clear: the music goes 10 to 12 dB under him slowly, never by jumps (`make_room`). Check with `checks/hear_mix.py`: every word understood.
- Every visible event has its sound (chapter 6 names them). No sound without a picture.
- Final: -15 LUFS, true peak at most -1.5 dBTP, loop without a click.

## 12. The order of work, with gates

**You may not go through a gate before its pictures exist and you have looked at them. At each gate write down the scores.** Commit after each gate. Tell the user in two short sentences where you are, times in IST.

| Gate | What must be there | Pass when |
| --- | --- | --- |
| G0 | this file read, engine copied, builds, `SET=hall` still draws a picture of the old film | the old picture looks as in `on-the-wall` |
| G1 | the three given files in place; `SET=fort` at 0.25, 0.60, 0.83, 1.75, 2.55, 3.8; `SET=jewel` at 0.1, 1.3, 3.0, 5.0; `SET=beasts` at 0.5, 2.2, 5.3 | they look like the reference pictures |
| G2 | voice cast, joined, `score.json` written, music as a sketch | `checks/natural.py` passes; the user has the sound |
| G3 | **the whole film in grey**: every shot with simple shapes, right cameras, right times, titles, sound; 270 x 480 | somebody who does not know the story can follow it without sound. Fix cameras now, not later |
| G4 | every set alone, finished: three stills each at 540 x 960, plus each important object from four sides | every still has at least 16 of 20 points (below) |
| G5 | whole film small (360 x 640), one still a second on sheets | every still at least 14 points; no two neighbouring shots alike |
| G6 | 1080p on GitHub, all checks | all pass; then send the preview with title, description and tags and **stop. Wait for the user's "render 4K"** |
| G7 | eight cut-outs in true 4K size (hands, eye, dog, gold, spikes, linen, wall, letters) | nothing angular, no noise, no swimming texture |
| G8 | 4K, checks, compare with the preview, deliver | chapter 14 |

### The score sheet for a picture: 0, 1 or 2 points each, 20 in all

1. Can a stranger say in one second what he sees?
2. Is there a front, a middle and a back?
3. Does one light come from one side, and do the shadows agree?
4. Is the brightest or sharpest place the thing the sentence speaks of?
5. Can one feel the size (a person, a door, a hand, an animal)?
6. Are materials told apart at a glance: stone, wood, iron, cloth, skin, gold?
7. Are edges worn, surfaces uneven, repetitions hidden?
8. Does everything stand on the ground, with contact shadows?
9. Does something move besides the camera?
10. Would you stop scrolling for this single picture?

**Be hard. If you give all your pictures 18 points, you are not looking.** Write for each picture the weakest of the ten points and repair that one first. Two rounds of repair for every set are normal, one is not enough.

## 13. Checks

```bash
node checks/hooks.mjs                       # something new every 5 s, titles never at the same time, captions long enough
python checks/natural.py                    # pace 13 to 16.5, naturalness 4.35 or more, real rests
python checks/flow.py                       # music without holes and jumps (the silence in S10 is wanted: exclude it by its mark)
python checks/hear_mix.py public/audio/mix.wav   # every word understood through the music
bash checks/film.sh out/FILM.mp4            # size, number of pictures, colour, freezes (S13 is not a freeze: his eyes and the camera move), black, loudness
python checks/steps.py out/FILM.mp4         # no doubled pictures, no jumps
python checks/sync.py out/FILM.mp4          # captions appear with the words
python checks/same.py 4K.mp4 PREVIEW.mp4    # the 4K is the approved film
```

And two for this film:
- Loop: picture 0 and the last picture, mean difference under 2.5 of 255 outside the hands.
- Speed of the ride: the way of the camera between `clap` and `guard` divided by the time is 330 to 350 metres a second.

## 14. Drawing on GitHub, and delivery

- Before every start look whether another film is being rendered in this repository or in `ai-animations`. If so, wait or use 10 computers. Never cancel, delete or change what is not yours.
- First write into `EFFORT` in `scripts/split.py` how many seconds one picture of each scene takes (your marks as names; draw one picture of each in the size of the preview and read the time): the pieces are then equally long. With the old names in it the script stops.
- Preview: copy `.github/render.example.json` to `.github/render.json`: `{"film": "one-clap", "width": 1080, "pieces": 60, "words": false, "computers": 20, "run": 1}` and push it. The pieces come back in the release `render-RUN` (`python3 tools/render.py status RUN`, `fetch RUN DIR`); `bash scripts/lay.sh 1080 DIR` lays titles, captions and sound over them. A changed word then costs no new picture. Expect 45 to 60 minutes on 20 computers. A 1080p picture should need 10 to 60 seconds; if one needs more than 90, repair the set.
- 4K: 120 to 130 pieces of equal work, measured from the preview; about 2 hours. Fetch while it runs.
- Deliver: `One Clap - 4K (2160x3840).mp4` (about 54 Mbit), a lighter copy, the full script with times, the texts of chapter 15, one .md with the whole code, a README with facts, sources and "what is our picture".
- Give every time in IST, with "about" when it is an estimate. Be honest about what you checked and what you did not. You cannot hear: say that you measured.

## 15. Texts

**YouTube title** (under 100 characters): `Clap Here and a Guard Hears It 1 km Away: The Fort No Army Could Break`

Others: `One Dog Saved This Fort. One Traitor Sold It. One Man Stayed.` · `70 Wounds, No Armour, No Saddle: The Last Night of Golconda (1687)` · `The Fort That Hears You #shorts`

**Description**

```
Clap your hands under the gate of this fort, and somebody on top of the hill, almost a kilometre away, can hear it.

Golconda, India, 1687. Some of the world's most famous diamonds came from its mines. An emperor comes to take it with a hundred guns and about a hundred thousand men. A stray dog barks and saves the fort. Gunpowder blows up the wrong way. After eight months one officer opens one small door at night. And one man, without armour, on a horse without a saddle, rides against an army.

His name was Abdur Razzaq Lari.

What the sources say
• The siege lasted from 28 January to 22 September 1687 (Siege of Golconda).
• The dog, the flooded powder tunnels, the ride with "no more than twelve" men, the nearly seventy wounds, the two surgeons and the emperor's words are told by T. W. Haig, Historic Landmarks of the Deccan (1907), after the chronicler Khafi Khan.
• The accounts give different names for the officer who opened the door, so we name nobody.
• The Hope and the Regent are Golconda diamonds; for the Koh-i-Noor it is the usual opinion, but not proven.
• The clap: visitors try it every day. That it served as an alarm is tradition.

What is our picture
Faces, clothes, the fight, the ring, the scales, the silent night under the dome. Nobody shown is a real person. The camera ride in the beginning flies at the speed of sound: 2.6 seconds up the hill.

Everything is made with our own computer programs. No stock video, no AI pictures.
Heights: Terrain Tiles (SRTM, ETOPO1). Coasts and rivers: Natural Earth. Hands and heads: MakeHuman (CC0).

Please like, share, and subscribe to @CalledtoServe

#Golconda #History #Shorts
```

**Tags** (under 500 characters): golconda fort, golconda, hyderabad, golconda fort clap, abdur razzaq lari, siege of golconda, 1687, aurangzeb, qutb shahi, tana shah, mughal empire, deccan, indian history, history of india, koh i noor, hope diamond, golconda diamonds, fort of india, untold history, true story, historical animation, 3d animation, history shorts, telangana, bravery

**Pinned comment:** One clap, one dog, one traitor, one man. Which ONE decided this story? 👇

**Instagram**

```
Clap here, and a guard hears it almost 1 km away. 👏

1687. A hundred guns. About a hundred thousand men. Eight months. This fort did not fall to any of them.

One stray dog saved it. One officer sold it. One man rode out against an army, without armour, on a horse without a saddle.

They counted nearly 70 wounds. And he was alive.

💬 Would you have turned around?
❤️ Please like, share, and follow @CalledtoServe

#Golconda #Hyderabad #IndianHistory #TrueStory #Animation
```

**Cover picture:** the frozen moment of S13 (him in white, sparks in the air), title ONE MAN; or the two hands under the arches, title ONE CLAP.

**"Altered content" question of YouTube:** No; it is 3D animation. Yes does no harm either.

## 16. Traps that have cost us hours

1. **A build fails silently and the old program goes on drawing old pictures.** Delete `build/lens` before you build, and set `OIDN`. If a change is not visible, this is the reason.
2. After changing the code of a shape delete its file in `cache/`, or you see the old shape.
3. A `Track` swings beyond a point when the next point is far away. Begin a new track where a movement really begins; hold still with a fixed camera, not with two equal points.
4. `look()` needs another "up" when the camera looks straight down (S7) or at the plate of the jewel (`{0, 0, 1}`).
5. Hands: check with numbers that no finger is inside another thing, and look at true size.
6. Repeating patterns become a moiré from far away: fade them out by the size of a pixel (`size` in the paint functions).
7. Very bright small things make fireflies: give flames a size, not only a brightness.
8. Two sets in one picture (transitions) cost double. Keep them short.
9. Captions of the last word of a passage need 0.17 s at least.
10. Remove temporary renders; the disk of the cloud computer is small.
11. Do not stop a render for a small mistake. Let it finish and draw only the wrong pictures again (`"list"`).
12. Do not tell the user that something is good because checks passed. Show it.
13. **A still cannot show a spin.** Draw every set as a small film as well (`lens frames DIR 360 640 0 125` with `SET=...`) and look at it picture by picture. The first version of the flight in this file swung round the guard at the end, and no still showed it.
14. A set drawn quickly (`LENS_DETAIL=0.5`) can look right and be wrong in full detail. While this file was written, a wall five centimetres thick closed the last arch; only a test with an empty cache and full detail showed it. Do that test for every set.

## 17. The first hour, step by step

```bash
bash tools/codex_setup.sh on-the-wall && source /workspace/scratch/golden-env.sh     # only in Codex cloud: compiler, denoiser, Python, voice
bash tools/new_film.sh one-clap on-the-wall && cd one-clap                            # the engine under the new name
rm -rf audio/takes/* src/captions.json                                                # the old voice
# 1. put fort.h, jewel.h, beasts.h (below) into lens/, then in lens/shots.h:
#      #include "fort.h"   #include "jewel.h"   #include "beasts.h"        after the other sets
#      SET("fort", Fort) SET("jewel", Jewel) SET("beasts", Beasts)         at the end of the list SETS
# 2. the map of the Deccan (chapter 8): the same script, another part of the world
python3 - <<'PY'
import re; p = "map/build_map.py"; s = open(p).read()
s = re.sub(r"(?m)^LON0, LAT0, KM = .*", "LON0, LAT0, KM = 79.0, 16.0, 75.0                # the middle of the map; one metre on the jewel is 75 km", s).replace("heights(7, lon, lat)", "heights(8, lon, lat)")
s = re.sub(r'names = \{"Nile".*?\}', 'names = {"Krishna", "Godavari", "Tungabhadra", "Bhima", "Penner", "Cauvery", "Kaveri", "Manjira", "Musi", "Wainganga", "Wardha", "Indravati", "Mahanadi"}', s, flags=re.S); open(p, "w").write(s)
PY
bash scripts/assets.sh                  # -> assets/map; prints: wall 1881 1281 heights 0..1.65 km, 21 rivers, land 62%
# 3. build and look
export OIDN=${OIDN:-$(bash scripts/tools.sh)}; rm -f build/lens; bash lens/build.sh
SET=fort   LENS_SPP=8  build/lens still fort.jpg   432 768 0.25,0.60,0.83,1.75,2.55,3.8
SET=jewel  LENS_SPP=10 build/lens still jewel.jpg 432 768 0.1,1.3,3.0,5.0
SET=beasts LENS_SPP=8  build/lens still beasts.jpg 480 480 0.5,2.2,5.05,5.3,5.55,5.8
```

The python lines need numpy, scipy, pillow, opencv-python-headless and pyshp. With `SET=...` the time counts from zero inside that set. In the film the times come from the stage clock (chapter 5): write `t - at("open")` for the fort, `t - at("jewel")` for the jewel. Keep `assets/hands`, `assets/faces` and `assets/letters` of `on-the-wall`; hands and heads need them.

The reference picture is `ONE-CLAP-reference-pictures.jpg`, beside this file. Lay your pictures next to it. What you must see: two real hands under honey-coloured arches with the fort in the opening; a hill with two ring walls; a guard with a dark beard; a large clear stone in a setting of gold; from high above a golden land with a blue sea at the right; a sandy dog with a curled tail; a dark horse in four phases of a gallop.

## 18. The three tested files

They were compiled and drawn with the engine of `on-the-wall` on 27 December 2026. They are a beginning, not the end: chapter 8 says what is still missing in each.

### FILE: one-clap/lens/fort.h

The fort, the two hands, the ride on the sound.

`````cpp
// Golconda, 1687: a hall with a dome behind the gate, arches that get smaller, walls on a hill of granite, a pavilion on the top. y is up, metres. The clap happens at CLAP; the hill lies toward -z.
#pragma once
#include "matter.h"
#include "hall.h"
#include "people.h"

struct Fort : Set {
  static constexpr float TOP = 118, HZ = -900; static V3 clap() { return {0, 1.42f, -9.f}; }          // under the middle of the dome, at the height of a man's chest
  /** The opening of a pointed arch: negative inside. w: half its width, h: its height, both to the point. */
  static float arch(float x, float y, float w, float h) { const float s = h - 1.18f * w, R = 1.30f * w; x = fabsf(x); if (y < s) return max(x - w, -y); return hypotf(x + R - w, y - s) - R; }
  /** The hill: granite, steep at the top, with terraces. */
  static float hill(float x, float z) { const float r = hypotf(x / 330, (z - HZ) / 420), n = fbm({x * .006f, 2, z * .006f}, 4); float h = TOP * expf(-powf(r * 1.55f, 2.4f)); h += 9 * n * smooth(1.6f, .5f, r) + 1.2f * fbm({x * .05f, 7, z * .05f}, 3) * smooth(0, 1.2f, h * .05f); const float flat = smooth(-330, -120, z); h = mix(h, .15f * n, flat); return mix(h, TOP, smooth(.115f, .075f, r)); }
  static float road(float z) { return 26 * sinf(z * .0105f) * smooth(-40, -160, z) * smooth(-890, -760, z); }          // the way up, x at every z
  Mesh ground(V3 e) const { const int nx = detail > .8f ? 700 : 420, nz = nx * 7 / 5; return sheet(nx, nz, [&](float u, float v) { const float x = e.x + (gather(u, .5f, 90) - .5f) * 2400, z = e.z - 200 + (gather(v, .59f, 90) - .59f) * 2600; return V3{x, hill(x, z), z}; }, [](V3 p, V3 n) { return n.y < .80f ? M_ROCK : M_SOIL; }); }
  static Mesh rock(int k) { return ball(46, 30, [=](V3 d) { return 1 + .34f * fbm(d * 1.1f + v3(k * 7.f), 3) + .05f * fbm(d * 5.f + v3(k), 3) - .22f * smooth(.2f, -.6f, d.y); }, M_ROCK); }
  /** A wall of cut stone along a line, with a walk on top and pointed merlons; every so often a round bastion. */
  static Mesh wall(const vector<V3>& p, float high, float thick, float every) { Mesh m; float run = every * .5f; for (size_t i = 0; i + 1 < p.size(); i++) { const V3 a = p[i], b = p[i + 1], d{b.x - a.x, 0, b.z - a.z}; const float L = len(d), yaw = atan2f(d.x, d.z); if (L < .01f) continue; const float lo = min(a.y, b.y) - 3, hi = max(a.y, b.y) + high; const Xf x = Tr((a.x + b.x) / 2, 0, (a.z + b.z) / 2) * Ry(yaw); boxInto(m, x * Tr(0, (lo + hi) / 2, 0), {thick, (hi - lo) / 2, L / 2 + .2f}, M_STONE); for (float q = 0; q < L; q += 1.9f) { boxInto(m, x * Tr(thick * .8f, hi + .55f, -L / 2 + q), {.30f, .55f, .62f}, M_STONE); boxInto(m, x * Tr(thick * .8f, hi + 1.25f, -L / 2 + q), {.30f, .20f, .34f}, M_STONE); }
      run += L; if (run > every) { run = 0; const float R = thick * 2.3f; Mesh t = sheet(40, 10, [=](float u, float v) { const float s = u * TAU, r = R * (1 + .10f * (1 - v)); return V3{r * sinf(s), mix(lo, hi + 1.0f, v), r * cosf(s)}; }, [](V3, V3) { return M_STONE; }); m.join(t, Tr(a.x, 0, a.z)); m.join(sheet(40, 3, [=](float u, float v) { const float s = u * TAU; return V3{R * v * sinf(s), hi + 1.0f, R * v * cosf(s)}; }, [](V3, V3) { return M_STONE; }), Tr(a.x, 0, a.z)); for (int k = 0; k < 16; k++) { const float s = k / 16.f * TAU; boxInto(m, Tr(a.x + R * .94f * sinf(s), hi + 1.6f, a.z + R * .94f * cosf(s)) * Ry(s), {.55f, .62f, .28f}, M_STONE); } } } return m; }
  /** The line on which the hill is `h` high, seen from its middle. */
  static vector<V3> contour(float h, float a0, float a1, int n) { vector<V3> r; for (int i = 0; i <= n; i++) { const float a = mix(a0, a1, (float)i / n), c = sinf(a), s = cosf(a); float lo = 10, hi = 900; for (int k = 0; k < 26; k++) { const float q = (lo + hi) / 2; (hill(c * q, HZ + s * q) > h ? lo : hi) = q; } r.push_back({c * lo, h, HZ + s * lo}); } return r; }
  /** The hall behind the gate: a dome on four arches; toward the hill the arches get smaller one after another, like a horn. */
  Mesh hall(float h) const { Sculpt s; s.add({{-11, -.5f, -21}, {11, 21, 3}}, [](V3 p) { return sdBox(p, {0, 9, -9}, {10.4f, 9.6f, 11.2f}, .12f); }); auto cut = [&](Field f, Box b) { s.cut(b, f); };
    cut([](V3 p) { const float a = max(arch(p.x, p.y, 6.6f, 11.4f), fabsf(p.z + 9) - 6.6f); return a; }, {{-7, -1, -16}, {7, 12, -2}}); cut([](V3 p) { return max(arch(p.z + 9, p.y, 6.6f, 11.4f), fabsf(p.x) - 6.6f); }, {{-7, -1, -16}, {7, 12, -2}});
    cut([](V3 p) { const V3 q = p - V3{0, 8.6f, -9}; const float r = len({q.x, q.y * .86f, q.z}); const float a = atan2f(q.x, q.z), rib = .07f * powf(fabsf(sinf(a * 8)), 6) * smooth(-.5f, 2.f, q.y) * smooth(7.0f, 5.5f, q.y); return r - 6.7f + rib; }, {{-7, 7, -16}, {7, 17, -2}});
    cut([](V3 p) { return max(arch(p.x, p.y, 2.7f, 7.6f), -(p.z + 3)); }, {{-3, -1, -3.2f}, {3, 8, 3}});                                              // the gate itself
    for (int k = 0; k < 4; k++) { const float w_ = 5.0f - .95f * k, z0 = -15.4f - 1.35f * k; cut([=](V3 p) { return max(arch(p.x, p.y, w_, w_ * 1.72f), fabsf(p.z - z0) - (k == 3 ? 1.3f : .70f)); }, {{-6, -1, z0 - 1.6f}, {6, 10, z0 + 1.6f}}); }             // smaller and smaller
    s.skin = [](V3 p) { return .010f * fbm(p * 2.2f, 3); }; s.skinReach = .03f; s.look = [](V3 p, V3 n) { return std::pair<uint8_t, uint8_t>{fabsf(n.y) < .5f && p.y < 3.2f ? M_STONE : M_PLASTER, 128}; }; return s.mesh({{-11, -.4f, -21.4f}, {11, 20, 3}}, h); }
  /** One leaf of the gate: teak, iron bands, and spikes as long as a hand, so that no elephant pushes it. */
  static Mesh leaf(int side) { Mesh m; const float W = 1.34f; Sculpt s; const float sg = side; s.add({}, [=](V3 p) { return max(sdBox(p, {0, 3.8f, 0}, {W, 3.8f, .09f}, .01f), arch(p.x + sg * W, p.y, 2.72f, 7.6f)); }); s.look = [](V3 p, V3) { return std::pair<uint8_t, uint8_t>{fabsf(fract(p.y / .92f) - .5f) > .40f ? M_METAL : M_WOOD, 60}; }; m = s.mesh({{-W - .1f, -.1f, -.2f}, {W + .1f, 7.8f, .2f}}, .02f);
    for (int j = 0; j < 14; j++) for (int i = 0; i < 5; i++) { const V3 c{-W + .27f + i * .53f, .92f + j * .46f, .09f}; if (arch(c.x + sg * W, c.y, 2.72f, 7.6f) > -.18f) continue; m.join(turned({{0, 0, 1}, {.075f, 0, 1}, {.070f, .025f, 1}, {.034f, .05f, 0}, {.020f, .15f, 0}, {0, .27f, 1}}, 14, M_METAL), Tr(c) * Rx(PI / 2)); } return m; }
  /** The pavilion on the summit: two floors of pointed arches, open to the wind. */
  Mesh pavilion(float h) const { Sculpt s; s.add({}, [](V3 p) { return min(sdBox(p, {0, 3.2f, 0}, {11, 3.2f, 7}, .08f), min(sdBox(p, {0, 9.0f, -1.5f}, {7.5f, 2.8f, 5}, .08f), min(sdBox(p, {0, 6.5f, 0}, {11.5f, .18f, 7.5f}), sdBox(p, {0, 11.9f, -1.5f}, {8.1f, .18f, 5.6f})))); }); for (int k = -2; k <= 2; k++) s.cut({}, [=](V3 p) { return max(arch(p.x - k * 4.2f, p.y - .2f, 1.55f, 5.0f), -(p.z + 5.6f)); }); for (int k = -1; k <= 1; k++) s.cut({}, [=](V3 p) { return max(arch(p.x - k * 4.6f, p.y - 6.75f, 1.6f, 4.3f), -(p.z + 5.2f)); }); for (int k = -1; k <= 1; k++) s.cut({}, [=](V3 p) { return max(arch(p.z - k * 4.2f, p.y - .2f, 1.5f, 5.0f), fabsf(p.x) - 10.2f); }); s.cut({}, [](V3 p) { return sdBox(p, {0, 3.1f, 0}, {10.2f, 2.9f, 6.2f}); }); s.cut({}, [](V3 p) { return sdBox(p, {0, 9.1f, -1.5f}, {6.8f, 2.4f, 4.3f}); }); s.look = [](V3, V3) { return std::pair<uint8_t, uint8_t>{M_PLASTER, 128}; }; return s.mesh({{-12, -.2f, -8}, {12, 12.4f, 8}}, h); }
  V3 sun = norm(V3{-.88f, .36f, -.08f});
  void build() override { w.sky = [this](V3 d, bool eye) { V3 c = dome(d, {.80f, .66f, .48f}, {.17f, .30f, .55f}, .50f); const float a = acosf(clampf(dot(d, sun), -1, 1)); c += V3{1, .74f, .44f} * (.60f * expf(-a * 4)); if (eye) { V3 q = d * (1.f / (max(.02f, d.y) + .10f)); const float k = smooth(.05f, .55f, fbm({q.x * .7f, 3, q.z * .7f}, 4)) * smooth(.02f, .16f, d.y); c = mix(c, V3{1.0f, .90f, .78f}, k * .45f); } else c = c * .55f; return c; }; w.paint = [](const World&, const Hit& h, float size, Skin& s) { if (h.mat == M_HAND) { handSkin(h, size, V3{.80f, .70f, .60f}, s); return; } if (personSkin(h, size, s)) return; common(h, size, s); if (h.mat == M_ROCK || h.mat == M_STONE || h.mat == M_PLASTER) { const float streak = smooth(.05f, .6f, gnoise({h.p.x * .35f, h.p.y * .05f, h.p.z * .35f}) + .3f * gnoise(h.p * 1.7f)); s.col = s.col * mix(V3{.74f, .71f, .66f}, V3{.40f, .38f, .35f}, streak * (h.mat == M_PLASTER ? .35f : .75f)); } if (h.mat == M_SOIL) { const float g = smooth(-.1f, .45f, fbm(h.p * .06f, 4)); s.col = mix(s.col * V3{.78f, .70f, .56f}, hex(0x5F6A35), g * .75f); } if (h.mat == M_LEAF) { s.col = mix(hex(0x2F3D1C), hex(0x6C7A3A), .5f + .6f * gnoise(h.p * 1.3f)); s.rough = .8f; s.coat = 0; } if (h.mat == M_WOOD) s.col = s.col * .55f; }; }
  void show(float t, float shutter, Shot& s) override;
};
/** The camera is the sound. It starts at the palms and is at the top after 2.61 seconds, exactly as sound would be. */
constexpr float CLAPS = .60f;
inline Cam rideCam(float t) { const V3 c = Fort::clap(), eye = c + V3{0, .27f, .50f}, far{0, 13.5f, -120}; Cam k; if (t < CLAPS) { const float x = go(t, 0, CLAPS); const V3 a = eye + V3{0, .01f, .05f - .05f * x}; k.look(a, a + norm(far - a), 66); k.focus = mix(.62f, .50f, x); k.lens = .0035f; return k; }
  // 896 metres to the terrace in 2.61 seconds: 343 metres a second, the speed of sound. The last metres are a brake (what is left halves again and again): a spline would shoot past him and swing round.
  static const V3 end{1.25f, 119.85f, -887.7f}, in = norm(V3{.10f, -.27f, -1}), P = end - in * 38.5f; static const float V = 372, T = 2.405f; const float u = t - CLAPS;
  static const Track from{{{0, eye}, {.125f, {0, 2.3f, -16.8f}}, {.233f, {0, 3.2f, -34}}, {.537f, {9, 12, -150}}, {.939f, {25, 25, -300}}, {1.431f, {-2, 60, -480}}, {1.923f, {-26, 106, -676}}, {T, P}, {T + .3f, P + in * (V * .3f)}}}, to{{{0, eye + norm(far - eye) * 60.f}, {.45f, {10, 40, -420}}, {1.25f, {-8, 100, -800}}, {1.97f, {0, 121.5f, -893}}, {2.4f, {0, 119.9f, -890.4f}}, {3.2f, {0, 119.72f, -890.4f}}}};
  const V3 at = u < T ? from(u) : end + (P - end) * expf(-(u - T) * V / 38.5f), look = to(min(u, 3.2f)); const float x = go(u, 0, .27f), y = go(u, 2.2f, 2.85f); k.look(at, look, mix(mix(66, 84, x), 34, y), 11 * sinf(u * 2.68f) * x * (1 - go(u, 1.9f, 2.6f))); k.focus = len(look - at); k.lens = .012f * y; return k; }
/** The viewer's own two hands. They meet flat, palm on palm, the hands turned against each other and the elbows out, as in real applause (folded hands would look like a prayer). The skin touches one
 *  picture before CLAPS and rests until the camera leaves. The distance is measured on the skin itself, so no finger ever goes through the other hand. */
inline void clapping(Set& S, float t, V3 c) { Arm& A = arm("m"); A.prepare("m", 3); const float gap = .175f * powf(1 - sat(t / (CLAPS - .04f)), 1.35f), open = sat(gap / .09f); Bends b;
  for (int f = 1; f < 5; f++) { b.j[f][0] = mix(-.10f, .07f + .02f * f, open); b.j[f][1] = mix(-.02f, .13f, open); b.j[f][2] = mix(-.03f, .07f, open); b.s[f] = (f - 2.2f) * mix(-.020f, -.050f, open); } b.j[0][0] = mix(-.10f, .02f, open); b.j[0][1] = mix(-.05f, .08f, open); b.j[0][2] = mix(0.f, .15f, open); b.s[0] = mix(-.42f, .20f, open);
  for (int k = 0; k < 2; k++) { const float lean = k ? .18f : 1.08f; const V3 F = norm(V3{1.1f * gap, cosf(lean), -sinf(lean)}), N0 = norm(V3{-cosf(gap), 0, -sinf(gap)}), N = norm(N0 - F * dot(N0, F)); Xf to, from; to.X = F; to.Y = cross(F, N); to.Z = -N; to.T = V3{.031f + gap, .115f, -.02f}; from.X = A.F0; from.Y = A.A0; from.Z = -A.N0; from.T = mix(A.wr, A.mid, .85f);
    const Xf w = to * undo(from) * A.rest[Arm::WRIST], W = k ? mirrored(w) : w; const V3 E{.40f + .4f * gap, k ? -.27f : -.22f, k ? .10f : .24f}, Sh{.24f, -.02f, .46f}; Mesh m = A.mesh(b, W, k ? mirrored(E) : E, k ? mirrored(Sh) : Sh, k, 3, .35f, M_HAND); float in = 1; for (const V3& v : m.p) in = min(in, (k ? -1.f : 1.f) * W.pt(v).x);
    S.put(S.fresh(k ? "clap-left" : "clap-right", std::move(m)), Tr((k ? -1.f : 1.f) * (gap - in - .0008f), 0, 0) * Tr(c) * W, 0, 200); } }
inline void Fort::show(float t, float shutter, Shot& s) { s.cam = rideCam(t); s.was = rideCam(max(0.f, t - shutter / 30)); const V3 e = s.cam.p; put(fresh("ground", ground(e)), Xf{}); put(model("gatehall", [this] { return hall(detail > .8f ? .055f : .09f); }), Xf{}); for (int k = 0; k < 2; k++) put(model("leaf" + std::to_string(k), [k] { return leaf(k ? 1 : -1); }), Tr(k ? -2.66f : 2.66f, 0, .4f) * Ry((k ? 1 : -1) * 1.25f) * Tr(k ? 1.34f : -1.34f, 0, 0)); put(model("pavilion", [this] { return pavilion(detail > .8f ? .05f : .08f); }), Tr(0, TOP, -900));
  put(model("wall-out", [] { vector<V3> p; for (int i = -14; i <= 14; i++) if (i) p.push_back({i * 30.f + (i > 0 ? -18.f : 18.f), hill(i * 30.f, -9 - .010f * i * i * 30) , -9 - fabsf((float)i) * i * (i > 0 ? 1.f : -1.f) * .9f}); vector<V3> l(p.begin(), p.begin() + 14), r(p.begin() + 14, p.end()); Mesh m = wall(l, 11, 2.2f, 58); m.join(wall(r, 11, 2.2f, 58)); return m; }), Xf{});
  put(model("wall-mid", [] { return wall(contour(38, -1.35f, 1.35f, 90), 8, 1.7f, 52); }), Xf{}); put(model("wall-top", [] { return wall(contour(84, -1.7f, 1.7f, 80), 7, 1.5f, 44); }), Xf{});
  for (int i = 0; i < 2600; i++) { const V3 q = hv(i, 5), r = hv(i, 9); const float a = q.x * TAU, d = 60 + 560 * sqrtf(q.y), x = d * sinf(a), z = HZ + d * cosf(a) * 1.15f; if (fabsf(x - road(z)) < 7 || z > -60 || hypotf(x, z + 900) < 34) continue; const float size = .7f + 7.5f * powf(q.z, 5); put(model("rock" + std::to_string(i % 5), [k = i % 5] { return rock(k); }), Tr(x, hill(x, z) + size * .25f, z) * Ry(r.x * 6) * Sc(size), 0, i); }
  for (int i = 0; i < 2200; i++) { const V3 q = hv(i, 25), r = hv(i, 29); const float a = q.x * TAU, d = 50 + 700 * sqrtf(q.y), x = d * sinf(a), z = HZ + d * cosf(a) * 1.2f; if (z > -36 || hypotf(x, z + 900) < 40 || fabsf(x - road(z)) < 5) continue; const float size = .5f + 2.1f * q.z * q.z; put(model("bush" + std::to_string(i % 4), [k = i % 4] { return ball(40, 26, [=](V3 d) { return (1 + .42f * fbm(d * 2.6f + v3(k * 5.f), 4)) * (d.y < 0 ? .8f : 1.f); }, M_LEAF); }), Tr(x, hill(x, z) + size * .45f, z) * Ry(r.x * 6) * Sc(size), 0, i); }
  if (t < CLAPS + .10f) clapping(*this, t, clap()); if (t > CLAPS && t < CLAPS + .5f) for (int i = 0; i < 160; i++) { const V3 q = hv(i, 61), d = norm(q - v3(.5f)); const float u = (t - CLAPS); const V3 p = clap() + d * (.05f + 1.4f * u * q.x) + V3{0, .10f * u, -3.f * u * q.y}; s.sparks.push_back({p, p, V3{1, .92f, .78f} * .10f, .0016f}); }
  { Folk f; f.id = 3; f.P = pose::command(0, {0, 1, 0}); f.P.rh = {-.30f, 1.15f, .28f}; f.P.settle(); f.m = mood::stern(); f.rh = 2; const Xf x = Tr(0, TOP + .02f, -890.4f) * Ry(.2f); human(*this, "sentry", f, x, x, 950, true, false); }
  w.suns.push_back({sun, V3{1, .86f, .64f} * 5.2f, .010f, 0}); w.panels.push_back({{0, 5.5f, 5}, {2.4f, 0, 0}, {0, 3.4f, 0}, V3{1, .90f, .74f} * 3.0f, 0, false}); s.haze.col = {.62f, .55f, .44f}; s.haze.thick = .00030f; s.haze.fall = .010f; s.g.exposure = 1.0f; s.g.contrast = 1.34f; s.g.vignette = .28f; s.g.bloom = .08f; }
`````

### FILE: one-clap/lens/jewel.h

The Deccan as a royal jewel.

`````cpp
// The Deccan as a jewel of an Indian king: seas of blue enamel over engraved waves, land of chased gold, coasts of gold wire, rivers of small diamonds, places set with stones. The plate is the plane z = 0: x east, y north, one metre is 75 km.
#pragma once
#include "matter.h"

/** A stone cut by planes: outward direction and distance from the middle. Every face is flat and polished. */
inline Mesh cutStone(const vector<std::pair<V3, float>>& P, uint8_t mat, uint8_t tone = 128) { Mesh m; for (size_t i = 0; i < P.size(); i++) { const V3 n = P[i].first, u = norm(cross(n, fabsf(n.y) < .9f ? V3{0, 1, 0} : V3{1, 0, 0})), v = cross(n, u), c = n * P[i].second; vector<V3> q{c - u * 9 - v * 9, c + u * 9 - v * 9, c + u * 9 + v * 9, c - u * 9 + v * 9}; for (size_t j = 0; j < P.size() && q.size() > 2; j++) if (j != i) { vector<V3> r; for (size_t k = 0; k < q.size(); k++) { const V3 a = q[k], b = q[(k + 1) % q.size()]; const float da = dot(a, P[j].first) - P[j].second, db = dot(b, P[j].first) - P[j].second; if (da <= 0) r.push_back(a); if ((da < 0) != (db < 0)) r.push_back(a + (b - a) * (da / (da - db))); } q = r; } if (q.size() < 3) continue; const uint32_t o = m.p.size(); for (const V3& a : q) m.add(a, n, mat, tone); for (size_t k = 1; k + 1 < q.size(); k++) m.tri(o, o + k, o + k + 1); } return m; }
/** The way India cut its great diamonds: a low dome of many faces over a flat ground, following the rough stone. */
inline Mesh mughalCut(int seed, float longer, uint8_t tone) { vector<std::pair<V3, float>> P{{{0, -1, 0}, .30f}, {{0, 1, 0}, .52f}}; auto ring = [&](int n, float up, float w, float turn) { for (int i = 0; i < n; i++) { const V3 h = hv(seed * 97 + i, n); const float a = (i + turn + .35f * (h.x - .5f)) * TAU / n, e = up + .06f * (h.y - .5f); V3 d{sinf(a) * cosf(e), sinf(e), cosf(a) * cosf(e)}; const float k = sqrtf(powf(sinf(a) * longer, 2) + powf(cosf(a), 2)); P.push_back({d, w * mix(1.f, k, cosf(e)) * (1 + .05f * (h.z - .5f))}); } }; ring(10, .10f, .98f, 0); ring(12, .52f, .90f, .5f); ring(10, .92f, .70f, .2f); ring(8, -.62f, .84f, .4f); return cutStone(P, M_GLASS, tone); }

struct Jewel : Set {
  int w_ = 0, h_ = 0; float x0 = 0, y0 = 0, st = .01f; vector<float> H, D, R; float now = 0;
  static V3 spot(float lat, float lon) { return {(lon - 79.0f) * 111.32f * .9612617f / 75, (lat - 16.0f) * 110.9f / 75, 0}; }
  static V3 golconda() { return spot(17.383f, 78.402f); } static V3 kollur() { return spot(16.72f, 80.03f); } static V3 machili() { return spot(16.17f, 81.13f); } static V3 goa() { return spot(15.50f, 73.83f); } static V3 daulatabad() { return spot(19.94f, 75.21f); }
  float read(const vector<float>& f, float x, float y) const { const float a = clampf((x - x0) / st, 0, w_ - 1.001f), b = clampf((y - y0) / st, 0, h_ - 1.001f); const int i = a, j = b; const float u = a - i, v = b - j; const float* q = &f[(size_t)j * w_ + i]; return mix(mix(q[0], q[1], u), mix(q[w_], q[w_ + 1], u), v); }
  void load() { const string dir = getenv("JEWEL") ? getenv("JEWEL") : maps; auto j = bytes(dir + "/wall.json"); string s(j.begin(), j.end()); auto get = [&](const char* k) { const size_t p = s.find(string("\"") + k + "\""); return strtof(s.c_str() + s.find(':', p) + 1, nullptr); }; w_ = get("w"); h_ = get("h"); x0 = get("x0"); y0 = get("y0"); st = get("step"); auto b = bytes(dir + "/wall.bin"); const size_t n = (size_t)w_ * h_; const float* f = (const float*)b.data(); H.assign(f, f + n); D.assign(f + n, f + 2 * n); R.assign(f + 2 * n, f + 3 * n); }
  /** Waves as a goldsmith engraves them: rows of small arcs, one behind the other. */
  static float waves(float x, float y) { const float W = .16f, S = .052f; float best = 0; for (int k = 0; k < 2; k++) { const int j = (int)floorf(y / S) - k; const float cx = x / W + .5f * (j & 1), dx = (fract(cx) - .5f) * W, dy = y - j * S, d = hypotf(dx, dy) / .083f; if (d < 1) { best = powf(.5f + .5f * cosf(d * TAU * 3.f), 1.5f); break; } } return best; }
  /** Height and kind of the plate: 0 enamel, 1 chased gold, 2 gold wire, 3 bed of a river. */
  float plate(float x, float y, int* what = nullptr) const { const float d = read(D, x, y), r = read(R, x, y), a = read(H, x, y); int k; float z; if (d < 0) { z = -.030f - .0045f * waves(x, y); k = 0; } else { const float ridge = powf(sat(a / 1.1f), 1.15f); z = .012f + .20f * ridge + .010f * sat(a * 3) * fbm({x * 7, y * 7, 2}, 4) + .0016f * sinf(x * 210) * sinf(y * 210) * (1 - ridge); k = 1; if (r < .020f) { z -= .016f * smooth(.020f, .008f, r); k = 3; } } const float e = fabsf(d); if (e < .015f) { z = max(z, .016f + .015f * sqrtf(1 - powf(e / .015f, 2))); k = 2; } if (what) *what = k; return z; }
  Mesh sheet_(float a, float b, float lo, float hi, float step) const { Mesh m = sheet((b - a) / step, (hi - lo) / step, [&](float u, float v) { const float x = mix(a, b, u), y = mix(lo, hi, v); return V3{x, y, plate(x, y)}; }, [](V3, V3) { return M_TILE; }); for (V3& n : m.n) if (n.z < 0) n = -n; return m; }
  /** Where the rivers' diamonds sit. */
  vector<V3> beads() const { vector<V3> b; for (float y = -6; y < 6; y += .031f) for (float x = -9; x < 9; x += .031f) { if (read(D, x, y) < .03f || read(R, x, y) > .011f) continue; bool near = false; for (size_t i = b.size() > 900 ? b.size() - 900 : 0; i < b.size(); i++) if (hypotf(b[i].x - x, b[i].y - y) < .034f) { near = true; break; } if (!near) b.push_back({x, y, plate(x, y) + .010f}); } return b; }
  /** A setting: a round bed of gold with eight claws, on a rosette of petals. */
  static Mesh setting() { Mesh m = sheet(90, 34, [](float u, float v) { const float a = u * TAU, r = v * 1.75f, petal = .5f + .5f * cosf(a * 12), rim = 1.45f + .28f * petal; float z = r < 1.02f ? .02f + .10f * smooth(.80f, 1.02f, r) : r < 1.14f ? .24f : .10f * sqrtf(max(0.f, 1 - powf((r - 1.14f) / max(.05f, rim - 1.14f), 2))) * (.75f + .25f * petal); return V3{min(r, rim) * sinf(a), min(r, rim) * cosf(a), r > rim ? -.05f : z}; }, [](V3, V3) { return M_GOLD; }); for (V3& n : m.n) if (n.z < 0) n = -n; for (int i = 0; i < 8; i++) { const float a = i * TAU / 8; m.join(ball(14, 10, [](V3 d) { return .11f * (1 + .7f * fabsf(d.z)); }, M_GOLD), Tr(1.04f * sinf(a), 1.04f * cosf(a), .26f)); } return m; }
  void build() override { load(); w.sky = [](V3 d, bool eye) { if (eye) return V3{.012f, .012f, .016f}; const float u = sat(d.z); V3 c = mix(V3{.035f, .030f, .028f}, V3{.20f, .22f, .26f}, u); auto window = [&](V3 n, float a, float b, V3 col) { const V3 q = norm(n), r = norm(cross(q, V3{0, 0, 1})), t = cross(r, q); const float z = dot(d, q); if (z <= 0) return V3{}; const float x = dot(d, r) / z, y = dot(d, t) / z; return col * (smooth(a + .05f, a - .05f, fabsf(x)) * smooth(b + .05f, b - .05f, fabsf(y)) * (.75f + .25f * smooth(.02f, .05f, fabsf(fract(x / a * 1.5f) - .5f)))); }; c += window({-.75f, .55f, .62f}, .42f, .55f, V3{6.2f, 5.2f, 3.9f}); c += window({.85f, .25f, .50f}, .26f, .60f, V3{1.6f, 2.0f, 2.6f}); c += window({.1f, -.9f, .55f}, .7f, .16f, V3{2.6f, 2.3f, 1.9f}); return c; }; w.paint = [this](const World&, const Hit& h, float size, Skin& s) { paint(h, size, s); }; }
  void paint(const Hit& h, float size, Skin& s) const { const V3 p = h.p; if (h.mat == M_TILE) { int k; const float z = plate(p.x, p.y, &k), e = max(.0012f, size * .8f); s.n = norm(V3{-(plate(p.x + e, p.y) - z) / e, -(plate(p.x, p.y + e) - z) / e, 1}); if (dot(s.n, h.n) < .2f) s.n = norm(s.n + h.n); if (k == 0) { const float w_ave = waves(p.x, p.y), far = smooth(0, -.9f, read(D, p.x, p.y)); s.col = mix(mix(hex(0x1E8C96), hex(0x0E4F86), far), hex(0x9FD8CF), w_ave * .55f); s.rough = .9f; s.coat = 1; s.shine = .03f; s.n = norm(mix(V3{0, 0, 1}, s.n, .35f)); } else { s.metal = 1; s.col = hex(0xF3CB6B); const float a = read(H, p.x, p.y); s.rough = k == 2 ? .10f : k == 3 ? .30f : mix(.36f, .15f, sat(a * 1.3f)) + .06f * gnoise(p * 60.f); if (k == 1) s.col = s.col * mix(.62f, 1.f, sat(.35f + a * 1.5f)); } return; }
    if (h.mat == M_GLASS) { const int c = h.tone * 255 + .5f; s.col = v3(1); s.rough = .02f; s.coat = 1; s.shine = .01f; s.clear = 1; s.ior = 2.1f; s.murk = c == 1 ? V3{2.6f, 1.6f, .25f} * 1.4f : c == 2 ? V3{3.2f, .35f, 1.8f} : V3{.05f, .04f, .06f}; return; } common(h, size, s); if (h.mat == M_GOLD) { s.rough = .14f; s.col = hex(0xF4CD6E); } }
  void show(float t, float shutter, Shot& s) override;
};
inline Cam jewelCam(float t) { const V3 K = Jewel::kollur(), G = Jewel::golconda(); static const Track from{{{0, K + V3{.10f, -.62f, .34f}}, {1.4f, K + V3{-.25f, -1.5f, .85f}}, {3.2f, V3{.9f, -2.7f, 5.0f}}, {5.0f, V3{1.05f, -4.6f, 11.6f}}}}, to{{{0, K + V3{0, 0, .05f}}, {1.4f, K + V3{-.10f, .25f, 0}}, {3.2f, V3{.8f, 1.35f, 0}}, {5.0f, V3{1.15f, 1.15f, 0}}}}; Cam c; c.look(from(t), to(t), 42, 4 * sinf(t * .8f), {0, 0, 1}); c.focus = len(to(t) - from(t)); c.lens = .016f; return c; }
inline void Jewel::show(float t, float shutter, Shot& s) { now = t; s.cam = jewelCam(t); s.was = jewelCam(max(0.f, t - shutter / 30)); const V3 e = s.cam.p, l = e + s.cam.f * (e.z / max(.15f, -s.cam.f.z)); const float hx = e.z * .9f + 1.1f, hy = e.z * 1.1f + 1.3f, a = max(-9.3f, min(e.x, l.x) - hx), b = min(9.3f, max(e.x, l.x) + hx), lo = max(-6.3f, min(e.y, l.y) - hy * .6f), hi = min(6.3f, max(e.y, l.y) + hy), step = max(detail > .8f ? .0045f : .009f, sqrtf((b - a) * (hi - lo) / (detail > .8f ? 1.8e6f : 5e5f))); put(fresh("plate", sheet_(a, b, lo, hi, step)), Xf{});
  static vector<V3> B; if (B.empty()) B = beads(); for (size_t i = 0; i < B.size(); i++) { const V3 q = B[i]; if (hypotf(q.x - l.x, q.y - l.y) > e.z * 2.2f + 2) continue; put(model("bead" + std::to_string(i % 3), [k = i % 3] { return mughalCut(40 + k, 1, 128); }), Tr(q) * Rx(PI / 2) * Ry(hf(i, 4) * 6) * Sc(.0155f), 0, i); }
  auto stone = [&](const string& n, int seed, float longer, int tone, V3 at_, float size, float turn) { put(model("setting", setting), Tr(at_.x, at_.y, plate(at_.x, at_.y)) * Sc(size)); put(model(n, [=] { return mughalCut(seed, longer, tone); }), Tr(at_.x, at_.y, plate(at_.x, at_.y) + size * .40f) * Rx(PI / 2) * Ry(turn) * Sc(size * .96f)); }; stone("kohinoor", 5, 1.10f, 128, kollur(), .17f, .3f); stone("blue", 8, 1.12f, 1, kollur() + V3{-.52f, .16f, 0}, .115f, 1.0f); stone("regent", 11, 1.0f, 128, kollur() + V3{.10f, .52f, 0}, .12f, 2.0f); stone("green", 14, 1.0f, 2, golconda(), .13f, .7f);
  s.haze.thick = 0; s.g.exposure = 1.15f; s.g.contrast = 1.22f; s.g.vignette = .30f; s.g.bloom = .11f; s.bounces = 5; s.more = 1.5f; }
`````

### FILE: one-clap/lens/beasts.h

The dog and the horse.

`````cpp
// The dog that saved a fort, and the horse without a saddle. Bodies described by distance (sculpt.h): bones, then flesh, all blended. Metres; they look along +z, y is up, feet at y = 0.
#pragma once
#include "folk.h"
#include "hall.h"

/** An Indian street dog, half a metre high at the shoulder. bark: 0 mouth shut, 1 wide open; up: how far the head is thrown up; beat: his step; sit: 0 stands. */
inline float dogAt(V3 p, float beat, float bark, float up, uint8_t* part = nullptr) {
  Bits b, dark; b.egg(p, {0, .385f, .115f}, {.078f, .105f, .125f}); b.egg(p, {0, .400f, -.05f}, {.066f, .078f, .16f}, .07f); b.egg(p, {0, .405f, -.195f}, {.066f, .078f, .085f}, .06f);          // deep chest, narrow waist, hips
  const V3 H = V3{0, .600f + .05f * up, .285f - .02f * up}; b.rod(p, {0, .435f, .165f}, H + V3{0, -.02f, -.03f}, .062f, .046f, .06f); b.egg(p, H, {.050f, .047f, .062f}, .03f);
  const V3 f = norm(V3{0, -.16f + .75f * up, 1}); b.rod(p, H + f * .035f + V3{0, -.004f, 0}, H + f * .125f + V3{0, -.010f, 0}, .031f, .019f, .02f);                                        // upper jaw
  const V3 j = norm(V3{0, -.30f + .75f * up - .75f * bark, 1}); b.rod(p, H + f * .030f + V3{0, -.022f, 0}, H + V3{0, -.022f, 0} + j * .105f, .022f, .012f, .012f);                       // lower jaw
  for (int s : {-1, 1}) { const V3 e = H + V3{s * .031f, .038f, -.018f}; b.rod(p, e, e + V3{s * .020f, .068f, -.004f}, .019f, .004f, .012f); const V3 eye = H + V3{s * .027f, .012f, .043f}; dark.d = min(dark.d, sdBall(p, eye, .0075f));
    for (int k : {-1, 1}) { const float a = beat * TAU + (s * k > 0 ? 0 : PI), z = k > 0 ? .150f : -.205f, sw = .075f * sinf(a), lift = .035f * max(0.f, cosf(a)); const V3 hip{s * .050f, k > 0 ? .33f : .36f, z}, knee{s * .050f, .185f, z + (k > 0 ? -.012f : .038f) + sw * .4f}, hock{s * .050f, .085f, z + (k > 0 ? .0f : -.030f) + sw * .7f}, foot{s * .050f, .018f + lift, z + .008f + sw}; b.rod(p, hip, knee, k > 0 ? .036f : .046f, .022f, .03f); b.rod(p, knee, hock, .021f, .014f, .01f); b.rod(p, hock, foot, .014f, .015f, .006f); b.egg(p, foot + V3{0, -.004f, .014f}, {.017f, .014f, .026f}, .01f); } }
  V3 t{0, .455f, -.265f}; for (int i = 0; i < 7; i++) { const float a = 2.2f + i * .62f; const V3 n = t + V3{0, sinf(a - 1.1f) * .043f, -cosf(a - 1.1f) * -.043f}; b.rod(p, t, n, .017f - .0012f * i, .0158f - .0012f * i, .008f); t = n; }                                                // the tail curls over the back
  dark.d = min(dark.d, sdBall(p, H + f * .140f + V3{0, -.004f, 0}, .0125f)); const float d = min(b.d, dark.d); if (part) *part = d == dark.d ? M_BLACK : M_HAIR; return d * .8f; }

/** A horse, 1.52 m at the withers. gait: 0..1 one stride of a gallop; rear: 0 on the ground, 1 reared up (turn the whole body with it). */
inline float horseAt(V3 p, float gait, uint8_t* part = nullptr) {
  Bits b, hoof; const float bob = .035f * sinf(gait * TAU); const V3 o{0, bob, 0}; b.egg(p, o + V3{0, 1.16f, .30f}, {.225f, .285f, .34f}); b.egg(p, o + V3{0, 1.14f, -.12f}, {.255f, .270f, .46f}, .16f); b.egg(p, o + V3{0, 1.22f, -.56f}, {.245f, .255f, .30f}, .16f); b.egg(p, o + V3{0, 1.40f, .22f}, {.075f, .11f, .26f}, .14f);          // chest, barrel, croup, withers
  const V3 a{0, 1.30f + bob, .48f}, m{0, 1.62f + bob * 1.6f, .74f}, h{0, 1.84f + bob * 2.f, .90f}; b.rod(p, a, m, .205f, .145f, .14f); b.rod(p, m, h, .145f, .098f, .06f);                                                                                                // the neck
  const V3 q = h + V3{0, -.02f, .04f}, n = h + V3{0, -.37f, .37f}; b.egg(p, q + V3{0, -.03f, .05f}, {.092f, .135f, .140f}, .06f); b.rod(p, q + V3{0, -.03f, .08f}, n, .104f, .066f, .05f); b.egg(p, n, {.060f, .066f, .074f}, .03f); b.egg(p, h + V3{0, -.17f, .05f}, {.062f, .130f, .110f}, .05f);          // the head, its jaw
  for (int s : {-1, 1}) { b.rod(p, h + V3{s * .045f, .06f, .02f}, h + V3{s * .062f, .195f, .035f}, .026f, .006f, .02f); hoof.d = min(hoof.d, sdBall(p, h + V3{s * .066f, -.055f, .155f}, .021f)); }
  static const float START[4] = {.00f, .10f, .52f, .64f}; for (int i = 0; i < 4; i++) { const bool fore = i > 1; const float s = i & 1 ? 1 : -1, u = fract(gait + START[i]), sw = cosf(u * TAU), fold = max(0.f, sinf(u * TAU)); const V3 hip{s * .135f, fore ? 1.02f : 1.10f, fore ? .40f : -.62f}, up = hip + bob * V3{0, 1, 0}; const float A = (fore ? .62f : .55f) * sw + (fore ? .10f : -.10f), L1 = fore ? .40f : .44f, L2 = fore ? .30f : .34f, L3 = .22f; const float k1 = A, k2 = A - (fore ? 1.25f : -.35f) * fold * (fore ? 1.f : 1.f) - (fore ? 0.f : .45f), k3 = k2 - (fore ? .9f : 1.1f) * fold + (fore ? 0.f : .45f); const V3 knee = up + V3{0, -cosf(k1) * L1, sinf(k1) * L1}, can = knee + V3{0, -cosf(k2) * L2, sinf(k2) * L2}, ft = can + V3{0, -cosf(k3) * L3, sinf(k3) * L3};
    b.rod(p, up, knee, fore ? .100f : .150f, .062f, .10f); b.rod(p, knee, can, .056f, .036f, .025f); b.rod(p, can, ft, .036f, .034f, .012f); hoof.rod(p, ft, ft + norm(ft - can) * .062f, .044f, .056f, .004f); }
  const float d = min(b.d, hoof.d); if (part) *part = d == hoof.d ? M_BLACK : M_CAMEL; return d * .8f; }

/** Only for looking: the dog at 0 to 4 (barks after 2), the horse from 5 on (one stride a second). */
struct Beasts : Set {
  void build() override { w.sky = [](V3 d, bool) { return dome(d, {.80f, .66f, .48f}, {.17f, .30f, .55f}, .5f); }; w.paint = [](const World&, const Hit& h, float size, Skin& s) { common(h, size, s); if (h.mat == M_HAIR) { const float f = fbm(h.po * 9.f, 3); s.col = mix(mix(hex(0xB98A55), hex(0xD9B07A), .5f + .6f * f), hex(0xEFE3CF), smooth(.02f, -.05f, h.po.y - .36f - .1f * fabsf(h.po.x) + (h.po.z < .05f ? .25f : 0.f))); s.rough = .8f; if (size < .004f) s.n = stuff::rough({h.po.x * 420, h.po.y * 420, h.po.z * 90}, h.n, .3f, .30f, [](V3 q) { return gnoise(q); }); } if (h.mat == M_CAMEL) { s.col = mix(hex(0x33261A), hex(0x5F4A34), .5f + .5f * fbm(h.po * 3.f, 3)); s.rough = .45f; s.coat = .35f; s.shine = .35f; if (size < .006f) s.n = stuff::rough({h.po.x * 300, h.po.y * 300, h.po.z * 60}, h.n, .3f, .14f, [](V3 q) { return gnoise(q); }); } }; }
  void show(float t, float, Shot& s) override { const bool dog = t < 5; const V3 c = dog ? V3{0, .42f, .05f} : V3{0, 1.15f, .15f}; const float r = dog ? 1.5f : 4.4f, a = dog ? .9f + .15f * t : 1.35f; s.cam.look(c + V3{r * sinf(a), dog ? .22f : .35f, r * cosf(a)}, c, dog ? 30 : 34); s.was = s.cam; s.jump = true; put(model("floor", [] { Mesh m; boxInto(m, Tr(0, -.05f, 0), {40, .05f, 40}, M_SOIL); return m; }), Xf{});
    if (dog) { const float bark = t > 2 ? .5f + .5f * sinf((t - 2) * 9) : 0; Mesh m = shape([=](V3 p) { return dogAt(p, t * .0f, bark, bark * .6f); }, {{-.3f, -.02f, -.5f}, {.3f, .9f, .6f}}, .006f, [=](V3 p) { uint8_t k; dogAt(p, 0, bark, bark * .6f, &k); return k; }); put(fresh("dog", std::move(m)), Xf{}); }
    else { const float g = fract(t); put(fresh("horse", shape([=](V3 p) { return horseAt(p, g); }, {{-.6f, -.1f, -1.6f}, {.6f, 2.3f, 1.7f}}, .014f, [=](V3 p) { uint8_t k; horseAt(p, g, &k); return k; })), Xf{}); }
    w.suns.push_back({norm(V3{.7f, .45f, .4f}), V3{1, .86f, .64f} * 4.6f, .012f, 0}); s.haze.thick = 0; s.g.exposure = 1; } };
`````

---

When everything is done, watch the film once without sound and once without picture. If one of the two alone tells the story, you have made it well.
