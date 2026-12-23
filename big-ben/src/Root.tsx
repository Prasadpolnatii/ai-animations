import React from "react";
import { Composition } from "remotion";
import { Hook } from "./scenes/Hook";
import { FPS, HEIGHT, HOOK, WIDTH } from "./timeline";

export const Root: React.FC = () => (
  <Composition
    id="Hook"
    component={Hook}
    durationInFrames={HOOK.duration * FPS}
    fps={FPS}
    width={WIDTH}
    height={HEIGHT}
  />
);
