import React from "react";
import { Composition, Folder } from "remotion";
import { FishTest } from "./FishTest";
import { Jonah } from "./Jonah";
import { StormTest } from "./StormTest";
import { FISH_SHOT_FRAMES, FPS, HEIGHT, TOTAL_FRAMES, WIDTH } from "./timeline";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Jonah" component={Jonah} durationInFrames={TOTAL_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Folder name="Tests">
      <Composition id="StormTest" component={StormTest} durationInFrames={150} fps={30} width={1080} height={1920} />
      <Composition id="FishTest" component={FishTest} durationInFrames={FISH_SHOT_FRAMES} fps={30} width={1080} height={1920} />
    </Folder>
  </>
);
