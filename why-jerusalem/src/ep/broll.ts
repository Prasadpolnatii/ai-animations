import type { ChapterId } from "./time";
import { B, W } from "./time";
import type { BrollInsert } from "./shots/Broll";

/**
 * Where each AI b-roll insert (BROLL_PROMPTS.md) plays, cued to the spoken
 * words. Inserts sit above the chapter's shots; when a file is missing the
 * shot underneath simply plays on.
 */
export const BROLL = (): Partial<Record<ChapterId, BrollInsert[]>> => ({
  c1: [
    { id: "br_c1_temple_build", at: W("c1_10", "herod's") - 0.2, until: W("c1_10", "john's") - 0.1, drift: [0, -0.6] },
    { id: "br_c1_standards", at: W("c1_18", "sent") - 0.2, until: W("c1_18", "crowds") - 0.1, drift: [0, 0.3] },
  ],
  c2: [{ id: "br_c2_nets", at: W("c2_07", "fishermen") - 0.3, until: B("c2_07").end + 0.3, drift: [0.6, 0] }],
  c3: [{ id: "br_c3_pilgrims", at: W("c3_10", "festival") - 0.2, until: W("c3_10", "psalms") - 0.1, drift: [-0.8, 0] }],
  c4: [
    { id: "br_c4_camps", at: W("c4_05", "packed") - 0.4, until: B("c4_05").end + 0.3 },
    { id: "br_c4_rooftop_guard", at: W("c4_08", "soldiers") - 0.3, until: W("c4_08", "stop") - 0.1, drift: [0.2, 0.4] },
    { id: "br_c4_palms", at: W("c4_11", "riding") - 0.2, until: B("c4_11").end + 0.3, drift: [0, -0.3] },
    { id: "br_c4_cavalry", at: W("c4_12", "pilate") - 0.2, until: W("c4_12", "two") - 0.1, drift: [-0.5, 0] },
    // The tables go over in the clip's first 2 s: land that on "Jesus overturns", in slow motion.
    { id: "br_c4_tables", at: W("c4_14", "jesus") - 0.25, until: B("c4_14").end + 1.4, rate: 0.7, drift: [0.3, 0.3] },
  ],
  c5: [
    { id: "br_c5_bread", at: W("c5_04", "breaks") - 0.3, until: W("c5_04", "christians") - 0.1, drift: [0, 0] },
    { id: "br_c5_torches", at: W("c5_09", "torches") - 0.2, until: W("c5_09", "identifies") - 0.1, drift: [0.3, 0] },
    // The fire clip morphs at ~4–6 s: use its clean opening, then its clean rooster ending.
    { id: "br_c5_fire", at: W("c5_13", "courtyard") - 0.2, until: W("c5_13", "three", 1) - 0.1, rate: 0.65, drift: [0.4, -0.2] },
    { id: "br_c5_fire_rooster", clip: "br_c5_fire", offset: 6.6, at: W("c5_13", "then") - 0.15, until: B("c5_13").end + 0.6, drift: [-0.3, 0] },
  ],
  c6: [
    { id: "br_c6_beam", at: W("c6_03", "soldiers") - 0.2, until: B("c6_03").end + 0.3, drift: [0, -0.4] },
    // Let the stone keep rolling under "To Rome, the matter was closed."
    { id: "br_c6_stone", offset: 1, rate: 1.15, at: B("c6_14").start - 0.2, until: B("c6_15").start + 2.2, drift: [0.4, 0] },
  ],
  c7: [
    { id: "br_c7_empty", at: B("c7_01").start - 0.1, until: W("c7_01", "empty") - 0.15, drift: [0, 0] },
    { id: "br_c7_ship", at: W("c7_05", "movement") - 0.2, until: W("c7_05", "antioch") - 0.3, drift: [0.6, 0] },
  ],
});
