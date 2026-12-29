import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

/** The letters of the channel: Inter Display. */
export const inter = "Inter Display";
let waiting: Promise<unknown> | null = null;
export const loadFonts = () => (waiting ??= Promise.all([["Black", "900"], ["Bold", "700"], ["SemiBold", "600"]].map(([name, weight]) => loadFont({ family: inter, url: staticFile(`fonts/InterDisplay-${name}.otf`), format: "opentype", weight }))));
loadFonts();
