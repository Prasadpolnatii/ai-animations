import React from "react";
import { Composition, Folder } from "remotion";
import { Paul } from "./Paul";
import { StormTest } from "./StormTest";
import { WreckTest } from "./WreckTest";
import { FPS, HEIGHT, TOTAL_FRAMES, WIDTH } from "./timeline";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Paul" component={Paul} durationInFrames={TOTAL_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Folder name="Tests">
      <Composition id="StormTest" component={StormTest} durationInFrames={250} fps={30} width={1080} height={1920} />
      <Composition id="WreckTest" component={WreckTest} durationInFrames={120} fps={30} width={1080} height={1920} />
    </Folder>
  </>
);
