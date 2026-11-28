import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

// Self-hosted variable fonts (latin subset, Google Fonts, SIL OFL) so renders work offline.
export const display = "Oswald";
export const body = "Inter";

loadFont({
  family: display,
  url: staticFile("fonts/Oswald-latin.woff2"),
  weight: "200 700",
  format: "woff2",
});

loadFont({
  family: body,
  url: staticFile("fonts/Inter-latin.woff2"),
  weight: "100 900",
  format: "woff2",
});
