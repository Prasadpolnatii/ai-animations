import React from "react";
import { AbsoluteFill, Sequence } from "remotion";
import { Narration, Score } from "./components/Soundtrack";
import { Intro } from "./scenes/Intro";
import { MapScene } from "./scenes/MapScene";
import { INTRO_FRAMES, TIMELINE_FRAMES, TIMELINE_OFFSET } from "./timeline";

export const TwelveApostles: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: "#0b0d17" }}>
      <Score />
      <Narration />
      <Sequence name="Map" from={TIMELINE_OFFSET} durationInFrames={TIMELINE_FRAMES}>
        <MapScene />
      </Sequence>
      <Sequence name="Intro" durationInFrames={INTRO_FRAMES}>
        <Intro />
      </Sequence>
    </AbsoluteFill>
  );
};
