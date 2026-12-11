# Art prompts: "Why 250 million Christians celebrate Christmas on January 7"

Each entry has the **file name**, **where it appears** (time and spoken line), the **canvas**, and a **prompt** to paste
into ChatGPT. Send the PNGs back (one folder, these file names). I'll clean them, scale them to the cast and wire each
one to its word. Things the reel already has and reuses: `bible.png`, `manger.png`, `sun.png`, `calendar.png` (style
reference).

**Priority:** ★★★ biggest visual upgrade · ★★ adds a lot · ★ nice to have.

---

## How to generate (read once)

1. **One ChatGPT chat per character.** Make the first image, then ask for each extra pose in the same chat:
   *"Same character, same outfit, same camera and lighting; only change the pose and expression to: …"*
2. **Paste this style block first** in every chat (it matches Paul, Jonah, Herod and the rest of your cast):

> **STYLE:** Stylized 3D animated feature-film render, soft rounded shapes, clay-like subsurface skin, soft studio
> lighting from the upper left, gentle rim light, rich but natural colours, crisp clean edges, high detail on fabric
> and materials. Historically plausible clothing and objects for the period named in the prompt.
> No text, no letters, no numbers, no logos, no watermark, no frame, no ground, no shadow on the floor.
> **Transparent background (PNG with alpha).**

3. **Characters:** add *"Full body, standing, centred, whole figure visible, feet touching the bottom of the image.
   Portrait 1024×1536."* **Props:** add the framing given with each prompt.
4. If ChatGPT paints a fake grey-and-white checkerboard, ask for a **plain solid white background** instead and I'll
   cut it out. Don't crop or resize.
5. **No text inside the art.** Every date, number and label is set in code, so it stays sharp and correct.

---

## 1. Characters

### ★★★ Julius Caesar: `caesar_julius_<pose>.png` (portrait 1024×1536)

Used at: "Back then, the Roman world ran on one calendar. **Julius Caesar's.**" (0:14) and "It still keeps
**Caesar's calendar**" (0:45).

> Julius Caesar around 46 BC, about 55 years old: a lean, angular face with high cheekbones, sharp eyes, a receding
> hairline with short combed-forward hair under a gold laurel wreath, clean-shaven. He wears a white wool toga with a
> broad purple border over a tunic, and red leather senatorial shoes. In his left hand he holds a partly unrolled
> parchment scroll (a calendar, its marks too small to read). Facing the viewer, turned slightly to his left (the
> viewer's right). Expression: **proud, confident, a faint smile.**

| file | pose and expression |
|---|---|
| `caesar_julius_neutral.png` | the first image |
| `caesar_julius_proud.png` | one hand raised, presenting the scroll like a decree, chin up |

### ★★★ Pope Gregory XIII: `gregory_<pose>.png` (portrait 1024×1536)

Used at: "By 1582, it was ten days off. So **Pope Gregory the thirteenth** simply deleted them." (0:23–0:28)

> Pope Gregory XIII in 1582, about 80 years old: a long full white beard, a kind but determined face, a white
> zucchetto skullcap. He wears a white cassock under a red velvet mozzetta (short shoulder cape) trimmed with white
> fur, a gold pectoral cross on a cord. He holds a wax-sealed parchment document (a papal bull) in one hand. Facing the
> viewer, turned slightly to his left. Expression: **calm, decisive.**

| file | pose and expression |
|---|---|
| `gregory_neutral.png` | the first image |
| `gregory_tear.png` | tearing pages off a large paper wall calendar held in front of him; loose pages flying; a satisfied half-smile |

### ★★ Russian Orthodox priest: `orthodox_priest.png` (portrait 1024×1536)

Used at: "The **Russian Orthodox Church**." (0:43), standing beside the church.

> A Russian Orthodox priest, about 55, a long grey-brown beard, kind serious eyes. He wears a black cassock with a
> gold-embroidered epitrachelion stole, a tall black kamilavka hat, and a large gold three-bar Orthodox cross on his
> chest. He holds a lit beeswax candle in both hands. Facing the viewer, turned slightly to his left. Expression:
> **serene, steadfast.**

### ★★ Ethiopian Orthodox priest: `ethiopian_priest.png` (portrait 1024×1536)

Used at: "And **Ethiopia** and Egypt's Coptic Christians celebrate the same day." (0:52)

> An Ethiopian Orthodox Tewahedo priest celebrating Genna (Christmas), about 50, warm dark-brown skin, a short grey
> beard. He wears a white cotton shamma robe with a woven coloured border over white clothes, a white turban, and holds
> an ornate silver Ethiopian processional hand cross in one hand and a fringed ceremonial umbrella of red and gold
> velvet over his shoulder with the other. Facing the viewer, turned slightly to his left. Expression: **joyful,
> dignified.**

---

## 2. Props

### ★★★ Orthodox church: `orthodox_church.png` (square 1536×1536)

Used at: "The **Russian Orthodox Church**." (0:43–0:46), standing on Moscow on the globe. It replaces the simple drawn
church.

> A Russian Orthodox church on a winter Christmas night, three-quarter view: white plastered walls, a tall central drum
> with a large gold onion dome and two smaller blue onion domes with gold stars, each topped with a gold three-bar
> Orthodox cross, arched windows glowing with warm candlelight, a dusting of snow on the roofs and window ledges.
> Whole building visible and centred, base touching the bottom of the image, no ground around it, no sky.

### ★★★ Blank calendar pages: `calendar_blank_red.png`, `calendar_blank_blue.png`, `calendar_blank_brown.png` (square 1024×1024)

Used at: every date in the reel (DEC 25, OCT 4 → OCT 15, JAN 7 → DEC 25, FEB 29, JAN 7 → JAN 8). The dates are set in
code on top of these.

**Attach your existing `calendar.png` (FEB 10) to the chat** and ask:

> Make this exact tear-off desk calendar as a glossy 3D icon, same angle, same lighting, same metal rings and torn
> paper edge, but **completely blank**: the top band is an empty solid colour and the white page is empty. No text, no
> numbers. Top band colour: **red** (#d63a2c).

Then in the same chat: *"Same image, only change the top band to **blue** (#2f7de1)"* → `calendar_blank_blue.png`,
and *"…to **old parchment brown** (#7a5a2e), the white page slightly aged cream"* → `calendar_blank_brown.png` (the
old calendar).

### ★★ Flying calendar pages: `calendar_pages.png` (landscape 1536×1024)

Used at: "Every 128 years, it **slipped a whole day**" (0:21) and "simply **deleted** them" (0:27).

> About ten blank tear-off calendar pages (white pages with an empty red top band, torn top edges) flying and
> tumbling through the air from left to right, at different angles and distances, some curling, motion blur on the
> fastest ones. No text, no numbers. All pages inside the image.

### ★★ Brass hourglass: `hourglass.png` (portrait 1024×1536)

Used at: "Caesar's year was **eleven minutes** too long." (0:18), with "+11 MINUTES A YEAR".

> An antique brass-and-walnut hourglass with glass bulbs, golden sand trickling, a tiny pile of sand above the
> neck, polished metal highlights. Upright, centred, whole object visible, base touching the bottom of the image.

### ★ Leap-day card: `leap_scroll.png` (landscape 1536×1024)

Used at: "In the year 2100, the old calendar **adds a leap day**. Ours doesn't." (1:05)

> An old Julian-style parchment calendar sheet, slightly curled, with a hand-drawn grid of empty day boxes in brown
> ink and one box glowing warm gold as if highlighted. No text, no numbers. Whole sheet visible, centred.

---

## 3. Optional: cover background

### ★ Orthodox Christmas night: `cover_christmas7.png` (portrait 1024×1536, opaque background is fine)

For the cover/thumbnail behind the title "CHRISTMAS ON JANUARY 7".

> An Orthodox Christmas Eve night scene: a white church with gold and blue onion domes in falling snow, warm
> candlelight in the windows, a bright star in a deep blue night sky above the domes, footprints in the snow leading to
> the door. Calm, festive, cinematic, same stylized 3D animated film look. **Keep the top third of the image as clear
> night sky** (the title goes there). No text.

---

## Checklist

| ★ | file(s) | appears at |
|---|---|---|
| ★★★ | `caesar_julius_neutral`, `caesar_julius_proud` | 0:14 "Julius Caesar's", 0:45 "Caesar's calendar" |
| ★★★ | `gregory_neutral`, `gregory_tear` | 0:23–0:28 "Pope Gregory the thirteenth simply deleted them" |
| ★★★ | `orthodox_church` | 0:43 "The Russian Orthodox Church" |
| ★★★ | `calendar_blank_red`, `calendar_blank_blue`, `calendar_blank_brown` | every date |
| ★★ | `orthodox_priest` | 0:43 beside the church |
| ★★ | `ethiopian_priest` | 0:52 "Ethiopia" |
| ★★ | `calendar_pages` | 0:21 "slipped a whole day", 0:27 "deleted them" |
| ★★ | `hourglass` | 0:18 "eleven minutes too long" |
| ★ | `leap_scroll` | 1:05 "adds a leap day" |
| ★ | `cover_christmas7` | the cover |
