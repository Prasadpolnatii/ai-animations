import React from "react";
import { AbsoluteFill, Easing, Interactive, interpolate, useCurrentFrame } from "remotion";
import { JOURNEY_COLORS, JOURNEY_NAMES } from "../data";
import { body, display } from "../fonts";
import { TOTAL_KM, WIDE, markOffset } from "../timeline";

// 16:9 has less height: everything a little smaller, the call to action on one line
const S = WIDE ? 0.78 : 1;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const pop = Easing.bezier(0.34, 1.56, 0.64, 1);

// Timed to the closing line: "One man. / Over fourteen thousand kilometres. / Thirteen letters bear
// his name, / almost half the books of the New Testament. / Which of Paul's letters means the most
// to you?" The whole route stays on the globe behind, colour-coded by journey.
const LINE_AT = 6; // the line starts 6 frames into the outro
const at = (word: string, fallback: number) => LINE_AT + markOffset("outro", word, fallback);
const fade = (frame: number, from: number, len = 12) => interpolate(frame, [from, from + len], [0, 1], clamp);

export const Outro: React.FC = () => {
  const frame = useCurrentFrame();
  const OVER = at("over", 1.1);
  const THIRTEEN = at("thirteen", 3.8);
  const ALMOST = at("almost", 5.7);
  const WHICH = at("which", 9.2);
  const km = TOTAL_KM;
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
        paddingBottom: WIDE ? 40 : 220,
        textShadow: "0 4px 24px rgba(0,0,0,0.85), 0 0 3px rgba(0,0,0,0.6)",
      }}
    >
      <Interactive.Div name="Kicker" style={{ fontSize: 50 * S, fontWeight: 500, letterSpacing: 6, color: "rgba(255,255,255,0.86)", opacity: fade(frame, LINE_AT - 2) }}>
        One man
      </Interactive.Div>
      <div
        style={{
          fontSize: 176 * S,
          fontWeight: 700,
          lineHeight: 1.02,
          color: "#ffc93c",
          textShadow: "0 0 60px rgba(255,201,60,0.45), 0 4px 24px rgba(0,0,0,0.8)",
          fontVariantNumeric: "tabular-nums",
          opacity: fade(frame, OVER - 4),
          scale: String(interpolate(frame, [OVER - 4, OVER + 12], [0.8, 1], { ...clamp, easing: pop })),
        }}
      >
        {Math.round(km).toLocaleString("en-US")} km
      </div>
      <Interactive.Div name="Measured" style={{ fontFamily: body, textTransform: "none", fontSize: 30 * S, color: "rgba(255,255,255,0.72)", opacity: fade(frame, OVER + 10) }}>
        Along the Roman roads and sea lanes, traced on our map.
      </Interactive.Div>
      <div style={{ marginTop: 44 * S, fontSize: 92 * S, fontWeight: 700, lineHeight: 1, color: "#ffffff", opacity: fade(frame, THIRTEEN - 3) }}>13 letters</div>
      <Interactive.Div
        name="Letters"
        style={{ fontFamily: body, textTransform: "none", fontSize: 38 * S, lineHeight: 1.3, maxWidth: 900, marginTop: 10, color: "#ffffff", opacity: fade(frame, ALMOST - 3) }}
      >
        bear his name: 13 of the New Testament's 27 books
      </Interactive.Div>
      <div style={{ display: "flex", gap: 22, marginTop: 30, opacity: fade(frame, ALMOST + 8) }}>
        {JOURNEY_NAMES.map((n, j) => (
          <div key={n} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 22, letterSpacing: 2, color: "rgba(255,255,255,0.8)" }}>
            <span style={{ width: 26, height: 6, borderRadius: 3, background: JOURNEY_COLORS[j] }} />
            {n}
          </div>
        ))}
      </div>
      <Interactive.Div
        name="Call to action"
        style={{
          marginTop: 70 * S,
          maxWidth: WIDE ? 1500 : 920,
          fontSize: 62 * S,
          fontWeight: 700,
          lineHeight: 1.06,
          color: "#0b0d17",
          textShadow: "none",
          padding: "24px 40px",
          borderRadius: 24,
          background: "#F5C736",
          boxShadow: "0 0 40px rgba(245,199,54,0.35)",
          opacity: fade(frame, WHICH - 2, 10),
          scale: interpolate(frame, [WHICH - 2, WHICH + 14], [0.6, 1], { ...clamp, easing: pop, output: "perceptual-scale" }),
        }}
      >
        Which of Paul's letters means the most to you?
      </Interactive.Div>
      <Interactive.Div name="Comment prompt" style={{ marginTop: 26 * S, fontSize: 40 * S, fontWeight: 500, letterSpacing: 3, color: "rgba(255,255,255,0.84)", opacity: fade(frame, WHICH + 40) }}>
        Tell us in the comments
      </Interactive.Div>
    </AbsoluteFill>
  );
};
