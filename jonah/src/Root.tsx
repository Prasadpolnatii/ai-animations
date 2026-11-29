import React from "react";
import { Composition } from "remotion";
import { FishTest } from "./FishTest";
import { StormTest } from "./StormTest";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="StormTest" component={StormTest} durationInFrames={150} fps={30} width={1080} height={1920} />
    <Composition id="FishTest" component={FishTest} durationInFrames={186} fps={30} width={1080} height={1920} />
  </>
);
