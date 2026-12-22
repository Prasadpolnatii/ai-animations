import { Composition } from "remotion";
import { InfySeadrillLogo } from "./InfySeadrillLogo";
import { DURATION } from "./timeline";

export const Root = () => (
  <Composition
    id="InfySeadrillLogo"
    component={InfySeadrillLogo}
    durationInFrames={DURATION}
    fps={30}
    width={1920}
    height={1080}
  />
);
