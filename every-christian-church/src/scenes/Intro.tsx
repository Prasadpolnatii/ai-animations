import React from "react";
import { AbsoluteFill, Easing, Interactive, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { display } from "../fonts";

export const Intro: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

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
          fontSize: 150,
          lineHeight: 1,
          color: "#fff1c9",
          opacity: interpolate(frame, [0, 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
          scale: interpolate(frame, [0, 14], [1.3, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
            output: "perceptual-scale",
          }),
        }}
      >
        One church.
      </Interactive.Div>
      <Interactive.Div
        name="Line 2"
        style={{
          fontSize: 150,
          lineHeight: 1,
          color: "#ffffff",
          opacity: interpolate(frame, [20, 30], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
          scale: interpolate(frame, [20, 34], [1.3, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
            output: "perceptual-scale",
          }),
        }}
      >
        2,000 years.
      </Interactive.Div>
      <Interactive.Div
        name="Line 3"
        style={{
          fontSize: 150,
          lineHeight: 1,
          color: "#ffc93c",
          opacity: interpolate(frame, [40, 50], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
          scale: interpolate(frame, [40, 54], [1.3, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
            output: "perceptual-scale",
          }),
        }}
      >
        Every split.
      </Interactive.Div>
    </AbsoluteFill>
  );
};
