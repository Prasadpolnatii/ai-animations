import React from "react";
import { AbsoluteFill, Easing, Interactive, interpolate, useCurrentFrame } from "remotion";
import { body, display } from "../fonts";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const Outro: React.FC = () => {
  const frame = useCurrentFrame();
  const billions = interpolate(frame, [16, 60], [0, 2.3], { ...clamp, easing: Easing.bezier(0.5, 0, 0.2, 1) });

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
        paddingBottom: 160,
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
        From 120 people to
      </Interactive.Div>
      <div
        style={{
          fontSize: 210,
          fontWeight: 700,
          lineHeight: 1.05,
          color: "#ffc93c",
          textShadow: "0 0 60px rgba(255,201,60,0.45)",
          fontVariantNumeric: "tabular-nums",
          opacity: interpolate(frame, [12, 22], [0, 1], clamp),
        }}
      >
        {billions.toFixed(1)} billion
      </div>
      <Interactive.Div
        name="Detail"
        style={{
          fontFamily: body,
          textTransform: "none",
          fontSize: 44,
          lineHeight: 1.3,
          maxWidth: 900,
          color: "#ffffff",
          opacity: interpolate(frame, [60, 74], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        The largest share now lives in sub-Saharan Africa: 31%, ahead of Europe's 22%.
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
        Pew Research Center, 2020 data
      </Interactive.Div>
      <Interactive.Div
        name="Call to action"
        style={{
          marginTop: 100,
          fontSize: 70,
          fontWeight: 700,
          lineHeight: 1.05,
          color: "#0b0d17",
          padding: "26px 44px",
          borderRadius: 24,
          background: "#F5C736",
          boxShadow: "0 0 40px rgba(245,199,54,0.35)",
          opacity: interpolate(frame, [116, 128], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          scale: interpolate(frame, [116, 132], [0.6, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.34, 1.56, 0.64, 1),
            output: "perceptual-scale",
          }),
        }}
      >
        When did it reach you?
      </Interactive.Div>
      <Interactive.Div
        name="Comment prompt"
        style={{
          marginTop: 28,
          fontSize: 44,
          fontWeight: 500,
          letterSpacing: 3,
          color: "rgba(255,255,255,0.8)",
          opacity: interpolate(frame, [136, 148], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        Comment your country
      </Interactive.Div>
    </AbsoluteFill>
  );
};
