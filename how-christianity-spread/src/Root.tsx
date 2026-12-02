import React from "react";
import { Composition, Folder } from "remotion";
import { Film } from "./Film";
import { AtlanticShot, CrossingShot } from "./sea/Shots";
import { FPS, HEIGHT, TOTAL_FRAMES, WIDTH } from "./timeline";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="EndsOfTheEarth" component={Film} durationInFrames={TOTAL_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Folder name="Shots">
      <Composition id="Shot-Atlantic" component={AtlanticShot} durationInFrames={300} fps={FPS} width={WIDTH} height={HEIGHT} />
      <Composition id="Shot-Crossing" component={CrossingShot} durationInFrames={300} fps={FPS} width={WIDTH} height={HEIGHT} />
    </Folder>
  </>
);
