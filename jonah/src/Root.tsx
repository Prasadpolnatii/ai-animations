import React from "react";
import { Composition, Folder, Still } from "remotion";
import { FishTest } from "./FishTest";
import { Jonah } from "./Jonah";
import { StormTest } from "./StormTest";
import { ThumbnailGlobe, ThumbnailGlobeQ } from "./ThumbnailGlobe";
import { Part1Cover, Part1CoverB } from "./Part1Cover";
import { FPS, HEIGHT, TOTAL_FRAMES, WIDTH } from "./timeline";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Jonah" component={Jonah} durationInFrames={TOTAL_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Folder name="Thumbnails">
      <Still id="ThumbnailGlobe" component={ThumbnailGlobe} width={WIDTH} height={HEIGHT} />
      <Still id="ThumbnailGlobeQ" component={ThumbnailGlobeQ} width={WIDTH} height={HEIGHT} />
      <Still id="Part1Cover" component={Part1Cover} width={WIDTH} height={HEIGHT} />
      <Still id="Part1CoverB" component={Part1CoverB} width={WIDTH} height={HEIGHT} />
    </Folder>
    <Folder name="Tests">
      <Composition id="StormTest" component={StormTest} durationInFrames={150} fps={30} width={1080} height={1920} />
      <Composition id="FishTest" component={FishTest} durationInFrames={186} fps={30} width={1080} height={1920} />
    </Folder>
  </>
);
