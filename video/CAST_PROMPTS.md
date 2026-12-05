# ChatGPT prompts for the 3D cast (Jonah reel)

Generate in **one ChatGPT conversation per character**: make the first image, then ask for each mood
"same character" in that same chat, so the face, outfit and colours stay identical.

**Before each prompt, paste this style block:**

> **STYLE:** Stylized 3D animated feature-film character render, soft rounded shapes, clay-like
> subsurface skin, soft studio lighting from the upper left, gentle rim light, rich but natural colours.
> Ancient Near East, 8th century BC, historically plausible clothing. Full body, standing, centred,
> whole figure visible with the feet touching the bottom of the image, no ground, no shadow, no text,
> no frame. **Transparent background (PNG with alpha).** Portrait 1024×1536.

For props use the same block, but replace "Full body … 1024×1536" with the framing given for each prop.

---

## Jonah: `jonah_<mood>.png` (most important, used in every scene and in a full-screen close-up)

> A Hebrew prophet named Jonah, about 40, warm olive-tan skin, full dark-brown beard, kind tired eyes,
> cream linen head-wrap, blue wool tunic with a brown leather belt and a simple cloak over one shoulder,
> leather sandals. Facing the viewer, turned slightly to his left (the viewer's right). Expression: **neutral, calm.**

Then, in the same chat, one image each: *"Same character, same outfit, same camera and lighting; only
change the expression and pose to:"*

| file | expression and pose |
|---|---|
| `jonah_neutral.png` | the first image |
| `jonah_happy.png` | relieved smile, holding a small ticket |
| `jonah_worried.png` | raised eyebrows, tense mouth, hands clasped |
| `jonah_sad.png` | head down, eyes lowered, shoulders slumped |
| `jonah_shout.png` | mouth wide open shouting, one arm raised, preaching |
| `jonah_angry.png` | furious frown, clenched fists, red cheeks |

## Sailors: `sailor_<mood>.png`, `sailor2_<mood>.png`

> A Phoenician sailor, weathered tan skin, short black beard, red knitted cap, short sleeveless
> sea-blue tunic, rope belt, bare feet. Expression: **neutral.**

Moods: `neutral`, `worried` (scared, looking up at the storm), `shout` (yelling, pointing).
Second sailor: same prompt but *"younger, clean-shaven, mustard-yellow head cloth"* → `sailor2_neutral.png`,
`sailor2_worried.png`.

## Assyrian soldier: `soldier.png`

> An Assyrian soldier, curled black beard, pointed conical bronze helmet, scale armour over a red tunic,
> holding a tall spear and a round shield, stern angry expression.

## King of Nineveh: `king_<mood>.png`

> The Assyrian king of Nineveh, long curled black beard, tall white-and-gold fez-like crown, rich purple
> robe with gold fringe and embroidery.

| file | expression and pose |
|---|---|
| `king_worried.png` | alarmed, hands raised |
| `king_sad.png` | repenting: crown in his hands, wearing a rough brown sackcloth over the robe, head bowed (Jonah 3:6) |
| `king_happy.png` | relieved joyful smile, arms open |

## Townspeople: `citizen1…6_<mood>.png`

Six different people (mix of men and women, ages and clothing colours: earthy browns, olive,
muted blues, plum). Prompt, changing the description each time:

> A citizen of ancient Nineveh: *[e.g. an older woman with a grey head shawl and an olive dress]*.

Moods for each: `worried` (fearful), `sad` (repenting, hands together, head bowed), `happy` (relieved,
smiling). Short on time? Make just `citizen_worried.png`, `citizen_sad.png` and `citizen_happy.png` (one person);
all six will use them.

---

## Props (landscape 1536×1024, transparent background, no text, no water, no ground)

**Ship: two images, same canvas, same camera** (so the crew can stand inside the boat):

> An ancient Phoenician wooden merchant ship, side view, **bow pointing left**, curved hull with a
> painted eye, one mast with a square cream sail with a red stripe, small red pennant. Whole ship visible,
> keel touching the bottom of the image.

Then: *"Same ship, same camera: show ONLY the hull (no mast or sail)"* → `ship_front.png`,
and *"ONLY the mast, sail and rigging, hull removed"* → `ship_back.png`.

**Great fish: two images, same canvas:**

> An enormous friendly-but-mighty great fish, side view, **facing left**, deep blue-grey back, pale belly,
> big expressive eye, whole body visible and centred, **mouth closed.**   → `fish_closed.png`

> Same fish, same camera, **mouth wide open** (dark inside), as if swallowing.   → `fish_open.png`

**Nineveh: `city.png`**

> The ancient walled city of Nineveh, front view: thick mud-brick walls with crenellations, two tall
> towers flanking a large arched gate with winged-bull guardian statues, glimpses of palace roofs behind,
> warm sandstone colours, base touching the bottom of the image.

**Ticket: `ticket.png`** (wide 1536×1024; I fit it to the 520 : 230 slot)

> An old cream papyrus boat ticket with torn edges and a perforated stub on the right, printed in dark
> ink: "ONE WAY" and below it "JOPPA PORT", empty space on the lower left for a stamp.
> Flat, straight-on view, no shadow.

---

## Tips

* **Check the transparency.** ChatGPT sometimes draws a fake grey-and-white checkerboard instead of real
  transparency. If that happens, ask again for a **plain solid white background** instead and I'll cut
  it out.
* Don't trim or resize anything. I'll auto-crop, align the feet and scale the whole set consistently.
* Name the files as above (or just tell me which is which) and send them all in one Drive folder.
