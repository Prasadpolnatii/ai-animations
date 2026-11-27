import React from "react";
import { Composition, Folder } from "remotion";
import { EveryChristianChurch } from "./EveryChristianChurch";
import { Intro } from "./scenes/Intro";
import { TimelineScene } from "./scenes/TimelineScene";
import { FPS, HEIGHT, INTRO_FRAMES, TIMELINE_FRAMES, TOTAL_FRAMES, WIDTH } from "./timeline";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="EveryChristianChurch"
        component={EveryChristianChurch}
        durationInFrames={TOTAL_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
      <Folder name="EveryChristianChurch-Scenes">
        <Composition
          id="Intro"
          component={Intro}
          durationInFrames={INTRO_FRAMES}
          fps={FPS}
          width={WIDTH}
          height={HEIGHT}
        />
        <Composition
          id="Timeline"
          component={TimelineScene}
          durationInFrames={TIMELINE_FRAMES}
          fps={FPS}
          width={WIDTH}
          height={HEIGHT}
        />
      </Folder>
    </>
  );
};
