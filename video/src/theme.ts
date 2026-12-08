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
