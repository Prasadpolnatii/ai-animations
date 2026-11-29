import React from "react";
import { AbsoluteFill, Sequence, interpolate, useCurrentFrame } from "remotion";
import { Globe } from "../components/Globe";
import { StoryOverlays } from "../components/StoryOverlays";
import { FishShot } from "../FishTest";
import { StormShot } from "../StormTest";
import { BeatCards, Header, StatCounter } from "../components/Hud";
import { MapSfx } from "../components/Soundtrack";
import { DEEP_IN, DEEP_OUT, FISH_SHOT_FRAMES, OUTRO_FRAMES, OUTRO_START, STORM_FRAMES, STORM_IN, STORM_OUT } from "../timeline";
import { Outro } from "./Outro";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const MapScene: React.FC = () => {
  const frame = useCurrentFrame();
  // In the outro the globe recedes behind the closing numbers.
  const recede = interpolate(frame, [OUTRO_START, OUTRO_START + 16], [0, 1], clamp);

  return (
    <AbsoluteFill
      name="Map"
      style={{ background: "radial-gradient(circle at 50% 62%, #1b1f3a 0%, #0b0d17 70%)" }}
    >
      <AbsoluteFill style={{ opacity: 1 - recede * 0.75, filter: `blur(${recede * 4}px)` }}>
        {/* the globe is hidden under the 3D storm, so it isn't drawn there */}
        {(frame < STORM_IN + 4 || frame > STORM_OUT - 4) && (frame < DEEP_IN + 4 || frame > DEEP_OUT - 4) ? <Globe /> : null}
        <StoryOverlays />
      </AbsoluteFill>
      {/* the storm climax: the 3D storm at sea, cut in from a dive into the clouds; lightning-white
          in and out */}
      <Sequence name="Storm at sea (3D)" from={STORM_IN} durationInFrames={STORM_FRAMES} layout="absolute-fill">
        <StormShot gain={0.75} />
        <AbsoluteFill style={{ background: "#e8eef8", opacity: interpolate(frame, [STORM_IN, STORM_IN + 8, STORM_OUT - 6, STORM_OUT], [0.9, 0, 0, 0.85], clamp) }} />
      </Sequence>
      <AbsoluteFill style={{ background: "#e8eef8", opacity: interpolate(frame, [STORM_OUT - 1, STORM_OUT, STORM_OUT + 12], [0, 0.85, 0], clamp), pointerEvents: "none" }} />
      {/* beneath the surface: the globe dips into the sea's colour, the underwater shot, and up out of
          its black (inside the fish) for "Three days. Three nights." */}
      <AbsoluteFill style={{ background: "#0a3a45", opacity: interpolate(frame, [DEEP_IN - 10, DEEP_IN], [0, 1], clamp) * (frame < DEEP_IN ? 1 : 0) }} />
      <Sequence name="Beneath the surface (3D)" from={DEEP_IN} durationInFrames={FISH_SHOT_FRAMES} layout="absolute-fill">
        <FishShot gain={0.85} />
        <AbsoluteFill style={{ background: "#0a3a45", opacity: interpolate(frame, [DEEP_IN, DEEP_IN + 8], [1, 0], clamp) }} />
      </Sequence>
      <AbsoluteFill style={{ background: "#000", opacity: interpolate(frame, [DEEP_OUT - 1, DEEP_OUT, DEEP_OUT + 14], [0, 1, 0], clamp) }} />
      <AbsoluteFill style={{ opacity: 1 - recede }}>
        <BeatCards />
        <StatCounter />
        {/* Fades in only after the opening hook card has gone (no text on text) */}
        <AbsoluteFill style={{ opacity: interpolate(frame, [0, 10], [0, 1], clamp) }}>
          <Header />
        </AbsoluteFill>
      </AbsoluteFill>
      <MapSfx />
      <Sequence name="Outro" from={OUTRO_START} durationInFrames={OUTRO_FRAMES} layout="absolute-fill">
        <Outro />
      </Sequence>
    </AbsoluteFill>
  );
};
