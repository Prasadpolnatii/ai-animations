import React from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { clamp, inOut } from "../ease";
import { Move, Plate } from "./Plate";

/** A lamp comes near the wall and the lettering catches it. */
export const Plaque: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames: n, fps } = useVideoConfig();
  const t = frame / fps;
  const flicker = 0.94 + 0.04 * Math.sin(t * 19) + 0.02 * Math.sin(t * 43);
  return (
    <AbsoluteFill style={{ backgroundColor: "black" }}>
      <Move
        scale={interpolate(frame, [0, n], [1.17, 1.05], clamp)}
        about={[0.2, 0.45]}
        x={interpolate(frame, [0, n], [46, -10], clamp)}
      >
        <Plate name="plaque_dim" />
        <Plate
          name="plaque_lit"
          style={{
            opacity: interpolate(t, [0.05, 1.15], [0, 1], inOut) * flicker,
          }}
        />
      </Move>
    </AbsoluteFill>
  );
};
