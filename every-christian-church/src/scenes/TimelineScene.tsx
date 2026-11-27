import React from "react";
import { AbsoluteFill, Sequence, interpolate, useCurrentFrame } from "remotion";
import { EventCards, Header } from "../components/Hud";
import { LeafLabels, Tree } from "../components/Tree";
import { OUTRO_FRAMES, OUTRO_START, TREE_COMPLETE } from "../timeline";
import { Outro } from "./Outro";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const TimelineScene: React.FC = () => {
  const frame = useCurrentFrame();
  // Once the outro starts, the tree recedes behind the closing numbers.
  const recede = interpolate(frame, [OUTRO_START, OUTRO_START + 16], [0, 1], clamp);
  const hudOut = interpolate(frame, [TREE_COMPLETE + 4, OUTRO_START], [1, 0], clamp);

  return (
    <AbsoluteFill
      name="Timeline"
      style={{ background: "radial-gradient(circle at 50% 35%, #1b1f3a 0%, #0b0d17 70%)" }}
    >
      <AbsoluteFill style={{ opacity: 1 - recede * 0.78, filter: `blur(${recede * 3}px)` }}>
        <Tree />
        <LeafLabels />
      </AbsoluteFill>
      <AbsoluteFill style={{ opacity: hudOut }}>
        <EventCards />
      </AbsoluteFill>
      <AbsoluteFill style={{ opacity: 1 - recede }}>
        <Header />
      </AbsoluteFill>
      <Sequence name="Outro" from={OUTRO_START} durationInFrames={OUTRO_FRAMES} layout="absolute-fill">
        <Outro />
      </Sequence>
    </AbsoluteFill>
  );
};
