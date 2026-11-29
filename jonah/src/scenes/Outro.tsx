import React from "react";
import { AbsoluteFill, Easing, Interactive, interpolate, useCurrentFrame } from "remotion";
import { body, display } from "../fonts";
import { markFrames } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const Outro: React.FC = () => {
  const frame = useCurrentFrame();
  // timed to the closing line: "You can run four thousand kilometers from your calling. / It will
  // still find you. / What is God calling you to?"
  const km = interpolate(frame, [14, 70], [0, 4000], { ...clamp, easing: Easing.bezier(0.5, 0, 0.2, 1) });
  const IT = 3 + markFrames("outro", "it", 3.9);
  const WHAT = 3 + markFrames("outro", "what", 5.6);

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
        You can run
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
        {Math.round(km / 10) * 10 >= 4000 ? "4,000" : (Math.round(km / 10) * 10).toLocaleString("en-US")} km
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
          opacity: interpolate(frame, [IT - 4, IT + 8], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        from your calling. It will still find you.
      </Interactive.Div>
      <Interactive.Div
        name="Source"
        style={{
          fontFamily: body,
          textTransform: "none",
          fontSize: 28,
          marginTop: 18,
          color: "rgba(255,255,255,0.55)",
          opacity: interpolate(frame, [IT + 4, IT + 16], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        Jonah 1–3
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
          opacity: interpolate(frame, [WHAT - 2, WHAT + 10], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          scale: interpolate(frame, [WHAT - 2, WHAT + 14], [0.6, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.34, 1.56, 0.64, 1),
            output: "perceptual-scale",
          }),
        }}
      >
        What is God calling you to?
      </Interactive.Div>
      <Interactive.Div
        name="Comment prompt"
        style={{
          marginTop: 28,
          fontSize: 44,
          fontWeight: 500,
          letterSpacing: 3,
          color: "rgba(255,255,255,0.8)",
          opacity: interpolate(frame, [WHAT + 20, WHAT + 32], [0, 1], {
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
