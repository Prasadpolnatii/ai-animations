import React from "react";
import { Composition } from "remotion";
import { Recitation } from "./Recitation";
import { FPS, HEIGHT, TOTAL, WIDTH } from "./timeline";

export const RemotionRoot: React.FC = () => (
  <Composition
    id="Recitation"
    component={Recitation}
    durationInFrames={TOTAL}
    fps={FPS}
    width={WIDTH}
    height={HEIGHT}
  />
);
