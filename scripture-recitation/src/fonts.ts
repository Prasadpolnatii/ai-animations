import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

// Self-hosted Google Fonts (SIL OFL) with full Telugu shaping tables.
export const display = "Ramabhadra";
export const serif = "Noto Serif Telugu";

loadFont({
  family: display,
  url: staticFile("fonts/Ramabhadra-Regular.ttf"),
  weight: "400",
});
loadFont({
  family: serif,
  url: staticFile("fonts/NotoSerifTelugu.ttf"),
  weight: "100 900",
});
