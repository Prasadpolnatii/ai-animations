/**
 * v2 "Stone & Scroll" design tokens.
 *  - Empire world (enemy records, ~70%): deep teal ground, cream ink, warm amber light.
 *  - Scroll world (Bible / Judah's voice, ~30%): bright cream paper, black serif, red highlights.
 *  - The Match: one red for the shared name, in both worlds.
 * Fonts are all SIL OFL, self-hosted (tools/fetch_fonts.py).
 */
export const T = {
  // Empire
  teal: "#0f2c35",
  tealDeep: "#081b21",
  tealLift: "#174450",
  cream: "#efe3c8",
  creamDim: "rgba(239, 227, 200, 0.62)",
  amber: "#f2b45c",
  // Scroll
  paper: "#f4eee2",
  paperShade: "#e6dccb",
  ink: "#16130f",
  inkSoft: "#4b4339",
  // the Match
  red: "#c8372d",
  redGlow: "rgba(222, 64, 48, 0.55)",
} as const;

export const F2 = {
  impact: "'Figtree', 'IBM Plex Sans', sans-serif", // heavy rounded sans for kinetic words + captions
  display: "'Playfair Display', Georgia, serif", // Scroll headings
  body: "'Libre Caslon Text', Georgia, serif", // Scroll quotes
  phoenician: "'Noto Sans Phoenician', sans-serif",
} as const;

/** Small caps label used in both worlds. */
export const label = (color: string) =>
  ({ fontFamily: F2.impact, fontWeight: 800, fontSize: 18, letterSpacing: "0.22em", textTransform: "uppercase", color }) as const;
