import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

export const montserrat = "Montserrat";
export const inter = "Inter";
export const oswald = "Oswald";
let waiting: Promise<unknown> | null = null;
export const loadFonts = () =>
  (waiting ??= Promise.all(
    [montserrat, inter, oswald].map((family) => loadFont({ family, url: staticFile(`fonts/${family}-latin.woff2`), weight: "100 900" })),
  ));
loadFonts();
