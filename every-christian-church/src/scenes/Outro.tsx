import React from "react";
import { AbsoluteFill, Easing, Interactive, interpolate, useCurrentFrame } from "remotion";
import { body, display } from "../fonts";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const Outro: React.FC = () => {
  const frame = useCurrentFrame();
  const count = Math.round(
    interpolate(frame, [20, 70], [25, 45000], { ...clamp, easing: Easing.bezier(0.5, 0, 0.2, 1) }),
  );

  return (
    <AbsoluteFill
      name="Outro"
      style={{
        justifyContent: "center",
        alignItems: "center",
        flexDirection: "column",
        textAlign: "center",
        fontFamily: display,
        textTransform: "uppercase",
        paddingBottom: 180,
      }}
    >
      <Interactive.Div
        name="Kicker"
        style={{
          fontSize: 48,
          fontWeight: 500,
          letterSpacing: 4,
          color: "rgba(255,255,255,0.8)",
          opacity: interpolate(frame, [0, 12], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        25 branches here. In reality:
      </Interactive.Div>
      <div
        style={{
          fontSize: 230,
          fontWeight: 700,
          lineHeight: 1.05,
          color: "#ffc93c",
          textShadow: "0 0 60px rgba(255,201,60,0.45)",
          fontVariantNumeric: "tabular-nums",
          opacity: interpolate(frame, [14, 24], [0, 1], clamp),
        }}
      >
        {count.toLocaleString("en-US")}
        {frame >= 70 ? "+" : ""}
      </div>
      <Interactive.Div
        name="Unit"
        style={{
          fontSize: 76,
          fontWeight: 700,
          color: "#ffffff",
          opacity: interpolate(frame, [60, 74], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        denominations
      </Interactive.Div>
      <Interactive.Div
        name="Source"
        style={{
          fontFamily: body,
          textTransform: "none",
          fontSize: 28,
          marginTop: 18,
          color: "rgba(255,255,255,0.55)",
          opacity: interpolate(frame, [70, 84], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        Estimate: Center for the Study of Global Christianity
      </Interactive.Div>
      <Interactive.Div
        name="Call to action"
        style={{
          marginTop: 120,
          fontSize: 74,
          fontWeight: 700,
          lineHeight: 1.05,
          color: "#ffffff",
          padding: "26px 44px",
          borderRadius: 24,
          background: "#ff2e7e",
          opacity: interpolate(frame, [120, 132], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          scale: interpolate(frame, [120, 136], [0.6, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.34, 1.56, 0.64, 1),
            output: "perceptual-scale",
          }),
        }}
      >
        Which branch are you?
      </Interactive.Div>
      <Interactive.Div
        name="Comment prompt"
        style={{
          marginTop: 28,
          fontSize: 44,
          fontWeight: 500,
          letterSpacing: 3,
          color: "rgba(255,255,255,0.8)",
          opacity: interpolate(frame, [140, 152], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        Tell us in the comments
      </Interactive.Div>
    </AbsoluteFill>
  );
};
