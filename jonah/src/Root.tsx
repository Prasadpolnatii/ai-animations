import React from "react";
import { Composition } from "remotion";
import { StormTest } from "./StormTest";

export const RemotionRoot: React.FC = () => (
  <Composition id="StormTest" component={StormTest} durationInFrames={150} fps={30} width={1080} height={1920} />
);
