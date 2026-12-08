import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";
import faces from "./data/fonts.json";

// Self-hosted Google Fonts (SIL OFL), fetched by tools/fetch_fonts.py. Loaded once, before the first frame.
for (const face of faces) {
  loadFont({
    family: face.family,
    url: staticFile(face.file),
    style: face.style,
    weight: face.weight,
    unicodeRange: face.unicodeRange,
    display: "block",
  });
}

// Dark museum palette: warm near-black walls, bone-white type, brass label accents.
export const C = {
  bg: "#0b0a09",
  panel: "rgba(16, 14, 12, 0.88)",
  panelSolid: "#14120f",
  ink: "#ede6d8",
  inkDim: "#b9b0a0",
  muted: "#8a8273",
  brass: "#c9a45c",
  hair: "rgba(237, 230, 216, 0.18)",
  enemy: "#c2603f", // basalt-red: the enemy's record
  judah: "#8fb3c4", // silver-blue: Judah's own voice
  green: "#79b56f",
  yellow: "#dbb54a",
  orange: "#dc8b40",
  paper: "#efe8d6",
  newsInk: "#1d1b18",
};

export const F = {
  serif: "'Cormorant Garamond', Georgia, serif",
  serifItalic: "'Cormorant Garamond', Georgia, serif",
  sans: "'IBM Plex Sans', Helvetica, Arial, sans-serif",
  mono: "'IBM Plex Mono', monospace",
  phoenician: "'Noto Sans Phoenician', sans-serif",
  hebrew: "'Noto Serif Hebrew', serif",
};

// Safe area for 1920x1080
export const SAFE = { x: 120, y: 100 };

export const EASE_OUT = [0.16, 1, 0.3, 1] as const;

export const RATING = {
  green: { color: C.green, word: "Confirmed", status: "Green · Confirmed" },
  yellow: { color: C.yellow, word: "Solid · one detail debated", status: "Yellow · One detail debated" },
  orange: { color: C.orange, word: "Debated", status: "Orange · Debated" },
} as const;

/**
 * Typography system (from the typography reference: size, weight, alignment, grouping, gaps).
 * - One modular scale (≈1.333, perfect fourth). A title is ~4–5× its secondary text, never a near-miss.
 * - Two weights per family, far apart: serif 600 for titles vs sans 400 for support; sans 600 only for
 *   small caps labels. Mono 500 is the "data" voice (coordinates, scale, credits, tags).
 * - One left edge (SAFE.x = 120) for everything on the left; right-hand cards share the right edge.
 * - Proximity: kicker→title is tight, title→support looser, group→group loosest (S scale below).
 */
export const T = {
  micro: 15, // data / credits (mono)
  caption: 20,
  label: 24, // kickers, small caps
  body: 32,
  lead: 42,
  h3: 56,
  h2: 76,
  h1: 100,
  display: 128,
} as const;

/** Spacing scale (px). Inside a group use xs–sm; between groups md–lg; card padding lg. */
export const S8 = { xxs: 6, xs: 12, sm: 20, md: 32, lg: 48, xl: 72 } as const;

/** Leading and tracking by role. */
export const LH = { display: 1.02, heading: 1.08, body: 1.38 } as const;
export const TRACK = { caps: "0.2em", capsSmall: "0.24em", display: "-0.01em" } as const;
