import { loadFont } from "@remotion/fonts";
import { Composition, staticFile } from "remotion";
import { Film } from "./film/Film";
import { DURATION, FPS, HEIGHT, WIDTH } from "./film/timeline";

for (const weight of ["400", "500", "600"]) {
  loadFont({ family: "IBM Plex Mono", url: staticFile(`fonts/ibm-plex-mono-latin-${weight}-normal.woff2`), weight });
}

export const RemotionRoot: React.FC = () => (
  <Composition id="CityScan" component={Film} defaultProps={{ samples: 10 }} durationInFrames={DURATION} fps={FPS} width={WIDTH} height={HEIGHT} />
);
