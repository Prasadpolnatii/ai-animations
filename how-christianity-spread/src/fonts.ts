import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

// Self-hosted variable fonts (latin subset, Google Fonts via Fontsource, SIL OFL) so renders work
// offline. display: Cinzel, Roman inscriptional capitals, for titles, headlines and region names;
// ui / body: Manrope, for pins, chips, numbers and sources.
export const display = "Cinzel";
export const body = "Manrope";
export const ui = "Manrope";
export const heavy = "Montserrat"; // thumbnails, matching the channel's best-performing covers

loadFont({
  family: display,
  url: staticFile("fonts/Cinzel-latin.woff2"),
  weight: "400 900",
  format: "woff2",
});

loadFont({
  family: body,
  url: staticFile("fonts/Manrope-latin.woff2"),
  weight: "200 800",
  format: "woff2",
});

loadFont({
  family: heavy,
  url: staticFile("fonts/Montserrat-latin.woff2"),
  weight: "700 900",
  format: "woff2",
});
