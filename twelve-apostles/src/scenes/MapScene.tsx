import React from "react";
import { AbsoluteFill, Sequence, interpolate, useCurrentFrame } from "remotion";
import { Globe } from "../components/Globe";
import { BeatCards, Header, StatCounter } from "../components/Hud";
import { MapSfx } from "../components/Soundtrack";
import { OUTRO_FRAMES, OUTRO_START } from "../timeline";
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
        <Globe />
      </AbsoluteFill>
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
