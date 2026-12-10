# Art prompts: Shipwreck reel ("Why Malta celebrates a shipwreck", Acts 27–28)

Every element below has a **file name**, **where it appears in the reel** (time and spoken line), the
**canvas**, and a **prompt** to paste into ChatGPT. Send the PNGs back (one folder, these file names) and I'll
cut them out, scale them to the cast and wire each one to its moment.

Already done and kept: the ship hull (`ship_front.png`) and both sailors (`sailor_*`, `sailor2_*`).

**Priority:** ★★★ replaces a stand-in drawing now on screen · ★★ new element that adds a lot · ★ nice to have.

---

## How to generate (read once)

1. **One ChatGPT chat per character.** Make the first image, then ask for each mood in the *same* chat with
   *"Same character, same outfit, same camera and lighting; only change the expression and pose to: …"*
   so the face and clothes stay identical.
2. **Paste the style block first** in every chat:

> **STYLE:** Stylized 3D animated feature-film render, soft rounded shapes, clay-like subsurface skin,
> soft studio lighting from the upper left, gentle rim light, rich but natural colours, crisp clean edges.
> Roman Eastern Mediterranean, 1st century AD, historically plausible clothing and objects.
> No text, no letters, no logos, no frame, no ground, no shadow on the floor.
> **Transparent background (PNG with alpha).**

3. **Characters:** add *"Full body, standing, centred, whole figure visible, feet touching the bottom of the
   image. Portrait 1024×1536."*
4. **Props and scenes:** add the framing given with each prompt.
5. **Transparency check:** if ChatGPT paints a fake grey-and-white checkerboard, ask for a **plain solid white
   background** instead. I'll cut it out.
6. Don't crop or resize. I trim and scale everything to one cast scale.

---

## 1. Characters

### ★★★ Paul: `paul_<mood>.png` (portrait 1024×1536)

Used at: "the apostle **Paul** is a prisoner" (0:08) · "Paul **warns** them: This voyage will end in disaster!"
(0:16) · "Nobody listens" (0:19) · on deck in the storm (0:27–0:35) · ashore on Malta (0:40).

> The apostle Paul, about 60, a short, wiry Jewish man with warm olive skin, a balding head with a fringe of
> grey-brown hair, a full greying beard and intense, kind eyes. He wears a plain rust-red wool travelling cloak
> over an undyed linen tunic, a leather belt and worn leather sandals. Light iron shackles on both wrists joined
> by a short loose chain: he is a prisoner on his way to Rome. Facing the viewer, turned slightly to his left
> (the viewer's right). Expression: **calm, steady, neutral.**

| file | expression and pose |
|---|---|
| `paul_neutral.png` | the first image |
| `paul_shout.png` | urgent warning: one arm raised, finger pointing up, mouth open, brows drawn together |
| `paul_sad.png` | arms lowered, head shaking slightly, disappointed, eyes down |
| `paul_worried.png` | braced against strong wind, gripping his cloak, hair and beard blown sideways, eyes on the sky |
| `paul_happy.png` | soaked through, dripping cloak, relieved warm smile, palms open (just reached the shore) |

### ★★ Julius the centurion: `centurion_<mood>.png` (portrait 1024×1536)

Used at: next to Paul at Caesarea, "a prisoner, shipped from Caesarea…" (0:08, Acts 27:1) · "Nobody listens"
(0:19, he trusted the captain, Acts 27:11).

> A Roman centurion named Julius, about 40, short dark hair, clean-shaven, strong jaw. Polished bronze helmet
> with a sideways (transverse) red horsehair crest, segmented iron armour over a red tunic, a red cloak, a
> vine-wood staff (vitis) in his right hand, a short sword (gladius) on his belt, military sandals. Facing the
> viewer, turned slightly to his right (the viewer's left). Expression: **stern, neutral.**

| file | expression and pose |
|---|---|
| `centurion_neutral.png` | the first image |
| `centurion_worried.png` | in the storm: helmet off under his arm, wet hair, looking up anxiously |

### ★★ The ship's captain: `captain_<mood>.png` (portrait 1024×1536)

Used at: "Nobody listens." (0:19): the captain waves Paul's warning away (Acts 27:11).

> A Greek-Egyptian ship's captain from Alexandria, about 50, sun-darkened skin, curly grey hair and a short
> grey beard, a gold earring, a faded blue sleeveless sailor's tunic with a rope belt, a sea-stained leather
> wrist guard, bare feet. Facing the viewer, turned slightly to his right. Expression: **confident, a smug
> half-smile.**

| file | expression and pose |
|---|---|
| `captain_neutral.png` | the first image |
| `captain_happy.png` | laughing, one hand waving dismissively ("relax, it's just a breeze") |
| `captain_worried.png` | in the storm: wide eyes, clutching a rope, cap blown off |

### ★★ James Smith, 1848: `smith.png` (portrait 1024×1536)

Used at: "In 1848, a **Scottish yachtsman** did the math." (0:44)

> James Smith of Jordanhill, a Scottish gentleman scholar and yachtsman in 1848, about 65, white side-whiskers,
> a kind clever face, round spectacles. Dark blue Victorian frock coat, high white collar and cravat,
> waistcoat with a watch chain. He holds an open leather notebook in one hand and a brass sextant in the other.
> **Victorian 1840s period, not ancient.** Facing the viewer, turned slightly to his left. Expression:
> **thoughtful, a small knowing smile.**

### ★ Maltese islanders: `islanders.png` (landscape 1536×1024)

Used at: "…make it to shore. **On Malta.**" (0:42, Acts 28:2: "the barbarous people showed us no little
kindness: for they kindled a fire").

> A small group of four 1st-century Maltese islanders (a fisherman, an older woman with a shawl, a young man
> carrying firewood, a girl), simple rough-wool clothing in earthy colours, standing around a crackling
> campfire, welcoming and kind, gesturing someone over to warm up. Whole group and the fire visible, group
> centred, feet touching the bottom of the image.

---

## 2. Ships and the wreck

### ★★★ Mast and sail for our hull: `ship_back.png` (same canvas as `ship_front.png`)

Used: every time the ship appears (the route head and the storm close-up). Today the code draws a simple mast
and sail behind your hull.

**Attach `public/cast/ship_front.png` to the chat** and ask:

> This is the hull of an ancient merchant ship (side view, bow pointing left). Create the matching **mast,
> yard, square sail and rigging only, no hull**, on exactly the same canvas size and camera, so it can be layered
> behind this hull. Square cream linen sail with two vertical rust-red stripes, slightly billowing, a small
> red pennant at the masthead, ropes running to the bow and stern. The mast foot must line up with the middle
> of the hull's deck.

### ★★ The Alexandrian grain ship: `grain_ship.png` (landscape 1536×1024)

Used at: "Two hundred and seventy-six people, on one **grain ship**." (0:12, Acts 27:6, 27:37–38): a hero shot.

> A large Roman-era Alexandrian grain freighter, side view, **bow pointing left**: a broad deep wooden hull, a
> tall swan-neck sternpost curling up at the stern, a painted eye on the bow, one big square main sail
> (cream with rust-red stripes), a small forward sail (artemon) on a slanted foremast, steering oars at the
> stern, sacks of wheat and clay amphorae stacked on deck, many tiny passengers along the rail. Whole ship
> visible, keel touching the bottom of the image, no water.

### ★★★ The wreck on the sandbar: `ship_wreck.png` (landscape 1536×1024)

Used at: "At dawn, they hit a **sandbar**, and the ship **breaks apart**." (0:38, Acts 27:41: "the forepart
stuck fast… the hinder part was broken with the violence of the waves").

> The same style of ancient merchant ship, side view, bow pointing left, **run aground**: the bow is stuck
> fast and tilted up on a pale sandbar, the stern is snapping off and splintering, broken planks and a torn
> sail flying, the mast cracked and leaning. Dramatic but not gory, no people. Whole ship and the sandbar
> visible, sandbar touching the bottom of the image, no sky.

### ★ Lifeboat: `skiff.png` (landscape 1536×1024)

Used at: the storm (Acts 27:16, 30): an alternative beat if we extend the cut.

> A small wooden ship's boat (skiff) with two oars, side view, pointing left, empty, whole boat visible,
> keel touching the bottom of the image.

---

## 3. Props

### ★★★ Cargo overboard: three separate files (square 1024×1024 each)

Used at: "they throw the **cargo overboard**" (0:26, Acts 27:18, 27:38). Today: drawn wooden crates.

> `cargo_sack.png`: a bulging hessian sack of wheat tied at the top, a few grains spilling out.
> `cargo_amphora.png`: a tall clay Roman amphora with two handles and a pointed base, lying at an angle.
> `cargo_crate.png`: a sturdy wooden cargo crate with rope handles and iron corner straps.

Each: *"Single object, centred, whole object visible, nothing else."*

### ★★ Four anchors: `anchor.png` (portrait 1024×1536)

Used at: "On the fourteenth night, they **sense land**." (0:36, Acts 27:29: "they cast four anchors out of
the stern"). The code drops four copies.

> An ancient Roman iron-and-lead ship's anchor with two curved arms and a wooden stock, a thick rope tied to
> the top ring, falling straight down. Whole anchor visible, centred.

### ★★ Open Bible: `bible.png` (landscape 1536×1024)

Used at: "Why? The answer is in **the Bible**." (0:05)

> A large old leather-bound Bible lying open, thick cream pages fanning slightly, a red ribbon bookmark, a soft
> warm golden glow rising from the pages, seen from slightly above. Pages blank (no readable text). Whole book
> visible, centred.

### ★★ Caesar: `caesar.png` (portrait 1024×1536)

Used at: "to stand trial before **Caesar**." (0:11, Acts 25:11). The emperor then was Nero.

> A white marble portrait bust of the Roman emperor Nero (about AD 60): young, heavy-jawed face, thick wavy
> hair combed forward in neat curls, short neck beard, on a small round marble pedestal, a laurel wreath, faint
> gold highlights. Whole bust and pedestal visible, centred, base touching the bottom of the image.

### ★★ Calendar page: `calendar.png` (square 1024×1024)

Used at: "Every **February tenth**…" (0:01) and the ending (0:58). Today: a flat drawn calendar.

> A tear-off desk calendar page as a chunky glossy 3D icon, slightly tilted: red top band, white page, big bold
> dark number **10**, and **FEB** in white on the red band. Clean, simple, centred.

(If the letters come out wrong, make it with a blank red band and a blank page and I'll set the text in code.)

### ★ Sun and stars: `sun.png`, `stars.png` (square 1024×1024 each)

Used at: "for days, **no sun, no stars**" (0:27, Acts 27:20). The code crosses them out.

> `sun.png`: a glossy stylized 3D sun icon, warm golden rays, centred.
> `stars.png`: a glossy stylized 3D crescent moon with three small stars, silver-blue, centred.

### ★★ The 1848 notebook: `notebook.png` (landscape 1536×1024)

Used at: the maths (0:47–0:56). Our numbers (476 ÷ 36 ≈ 13) are animated on top of it in code.

> An open Victorian leather field notebook seen from above, aged cream pages with faint ruled lines and a
> hand-drawn sketch of a coastline and a ship's course in brown ink, a brass sextant and a pair of brass
> dividers resting across it, a pencil. Pages otherwise blank (no readable writing). Centred, whole notebook
> visible.

---

## 4. Scene cards (rounded-corner pictures that pop up over the map)

These are full pictures, **not** cut-outs: **solid background is fine**, landscape 1536×1024, and **text-free**.

### ★★★ Malta's shipwreck feast today: `malta_feast.png`

Used at: the hook, "…to celebrate **a shipwreck**." (0:03) and the callback "Malta celebrates a shipwreck"
(0:58).

> The Feast of St Paul's Shipwreck in Valletta, Malta, on a February evening: a richly carved wooden statue of
> the apostle Paul carried shoulder-high in a street procession by men in white, honey-coloured limestone
> baroque buildings with Maltese enclosed wooden balconies, red-and-white banners, falling confetti, warm
> street lights, joyful crowd, festive and bright. Same stylized 3D animated film look as the characters.

### ★★ The storm at sea: `storm.png`

Used at: "Then a hurricane hits… **Euroclydon**." (0:20–0:23), behind the title.

> A furious night storm over the open Mediterranean: towering black-blue clouds swirling down from the
> north-east, a jagged lightning bolt, huge foam-capped waves, sheets of slanting rain, a tiny ancient
> merchant ship with a square sail heeling over in the middle distance. Dramatic, cinematic, same stylized 3D
> look.

### ★★★ Everyone reaches the shore: `shore.png`

Used at: "But all **276** make it to shore." (0:40, Acts 27:44: "some on boards, and some on broken pieces
of the ship… they escaped all safe to land").

> Dawn breaking over a rocky bay on Malta: dozens of tiny survivors swimming and floating on planks and broken
> ship timbers towards a pebbly beach, people helping each other out of the surf, the broken ship stuck on a
> sandbar in the background, warm hopeful sunrise light through clearing storm clouds. Stylized 3D animated
> film look.

---

## Checklist (what to send back)

| ★ | file | replaces / adds |
|---|---|---|
| ★★★ | `paul_neutral` `paul_shout` `paul_sad` `paul_worried` `paul_happy` | the drawn Paul |
| ★★★ | `ship_back` | the drawn mast and sail |
| ★★★ | `ship_wreck` | the tilting hull at the sandbar |
| ★★★ | `cargo_sack` `cargo_amphora` `cargo_crate` | the drawn crates |
| ★★★ | `malta_feast` | new: hook and callback |
| ★★★ | `shore` | new: all 276 reach land |
| ★★ | `centurion_neutral` `centurion_worried` | new: Julius |
| ★★ | `captain_neutral` `captain_happy` `captain_worried` | new: "Nobody listens" |
| ★★ | `smith` | new: the 1848 yachtsman |
| ★★ | `grain_ship` | new: hero shot of the grain ship |
| ★★ | `anchor` | new: four anchors |
| ★★ | `bible` | new: "the answer is in the Bible" |
| ★★ | `caesar` | new: "trial before Caesar" |
| ★★ | `calendar` | the drawn calendar |
| ★★ | `storm` | new: behind "Euroclydon" |
| ★★ | `notebook` | new: under the 1848 maths |
| ★ | `islanders` `skiff` `sun` `stars` | new |
