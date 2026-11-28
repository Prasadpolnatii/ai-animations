import React from "react";
import { AbsoluteFill, Easing, Interactive, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { display } from "../fonts";

export const Intro: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  // The text is gone before the map (header, first card) starts showing through.
  const textOut = interpolate(frame, [durationInFrames - 24, durationInFrames - 13], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      name="Intro"
      style={{
        background: "radial-gradient(circle at 50% 40%, #1b1f3a 0%, #0b0d17 70%)",
        justifyContent: "center",
        alignItems: "center",
        flexDirection: "column",
        gap: 10,
        fontFamily: display,
        fontWeight: 700,
        textTransform: "uppercase",
        textAlign: "center",
        opacity: interpolate(frame, [durationInFrames - 12, durationInFrames], [1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
      }}
    >
      <Interactive.Div
        name="Line 1"
        style={{
          fontSize: 118,
          lineHeight: 1,
          color: "#fff1c9",
          opacity: textOut * interpolate(frame, [0, 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
          scale: interpolate(frame, [0, 14], [1.3, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
            output: "perceptual-scale",
          }),
        }}
      >
        12 ordinary men.
      </Interactive.Div>
      <Interactive.Div
        name="Line 2"
        style={{
          fontSize: 110,
          lineHeight: 1.05,
          color: "#ffffff",
          opacity: textOut * interpolate(frame, [22, 32], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
          scale: interpolate(frame, [22, 36], [1.3, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
            output: "perceptual-scale",
          }),
        }}
      >
        1 room.
      </Interactive.Div>
      <Interactive.Div
        name="Line 3"
        style={{
          fontSize: 110,
          lineHeight: 1.05,
          color: "#ffc93c",
          opacity: textOut * interpolate(frame, [44, 54], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
          scale: interpolate(frame, [44, 58], [1.3, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
            output: "perceptual-scale",
          }),
        }}
      >
        3 continents.
      </Interactive.Div>
    </AbsoluteFill>
  );
};
