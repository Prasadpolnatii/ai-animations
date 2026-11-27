import React from "react";
import { AbsoluteFill, Sequence } from "remotion";
import { Intro } from "./scenes/Intro";
import { TimelineScene } from "./scenes/TimelineScene";
import { INTRO_FRAMES, TIMELINE_FRAMES, TIMELINE_OFFSET } from "./timeline";

export const EveryChristianChurch: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: "#0b0d17" }}>
      <Sequence name="Timeline" from={TIMELINE_OFFSET} durationInFrames={TIMELINE_FRAMES}>
        <TimelineScene />
      </Sequence>
      <Sequence name="Intro" durationInFrames={INTRO_FRAMES}>
        <Intro />
      </Sequence>
    </AbsoluteFill>
  );
};
