import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

// Fonts are self-hosted in public/fonts (OFL-licensed Google Fonts, variable
// weights) so renders never depend on network access.
const load = (family: string, file: string, weight: string, style: "normal" | "italic" = "normal") => {
  loadFont({ family, url: staticFile(`fonts/${file}`), weight, style, format: "woff2" }).catch((e) => {
    console.error(`Font ${family} failed`, e);
  });
  return family;
};

export const fonts = {
  display: load("Playfair Display", "PlayfairDisplay.woff2", "400 900"),
  label: load("Oswald", "Oswald.woff2", "200 700"),
  type: load("Special Elite", "SpecialElite.woff2", "400"),
  hand: load("Caveat", "Caveat.woff2", "400 700"),
  serif: load("EB Garamond", "EBGaramond.woff2", "400 800"),
  serifItalic: load("EB Garamond Italic", "EBGaramond-Italic.woff2", "400 800", "italic"),
};

export const colors = {
  ink: "#1d1a16",
  inkSoft: "#3b3128",
  paper: "#efe6d2",
  paperDark: "#d9cbb0",
  red: "#c8302a",
  redDeep: "#8f1d18",
  gold: "#c99a2e",
  highlight: "rgba(255, 210, 0, 0.55)",
  water: "#4d6a6c",
  black: "#0b0a09",
};
