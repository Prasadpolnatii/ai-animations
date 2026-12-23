import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

// Self-hosted variable fonts (latin subset, Google Fonts, SIL OFL) so renders work offline.
export const display = "Oswald"; // watermark
export const heavy = "Montserrat"; // hook and captions, matching the channel's covers

loadFont({
  family: display,
  url: staticFile("fonts/Oswald-latin.woff2"),
  weight: "200 700",
  format: "woff2",
});

loadFont({
  family: heavy,
  url: staticFile("fonts/Montserrat-latin.woff2"),
  weight: "700 900",
  format: "woff2",
});
