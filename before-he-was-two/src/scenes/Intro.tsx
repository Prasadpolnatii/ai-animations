import React from "react";
import { AbsoluteFill, Easing, Interactive, interpolate, useCurrentFrame } from "remotion";
import { display } from "../fonts";
import { SHOT_COMPONENTS } from "../shots";
import { INTRO_FRAMES, WIDE, lineStart, markOffset } from "../timeline";

// The cold open: the star over Bethlehem (3D) while the hook card builds line by line with the
// narration ("Born far from home. Hunted by a king. A refugee in Egypt. And He wasn't even two").
// It fades to black as the map's dive from space begins.

const HOOK_GOLD = "#F5C736";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const easeOut = Easing.bezier(0.16, 1, 0.3, 1);

const LINES = [
  { word: null, text: "Born far from home.", gold: false },
  { word: "hunted", text: "Hunted by a king.", gold: false },
  { word: "refugee", text: "A refugee in Egypt.", gold: false },
  { word: "and", text: "Not even two.", gold: true },
];

const HookCard: React.FC<{ frame: number }> = ({ frame }) => {
  const enter = interpolate(frame, [4, 16], [0, 1], { ...clamp, easing: easeOut });
  const exit = interpolate(frame, [INTRO_FRAMES - 18, INTRO_FRAMES - 6], [0, 1], clamp);
  return (
    <div style={{ position: "absolute", top: WIDE ? 150 : 300, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
      <Interactive.Div
        name="Hook card"
        style={{
          padding: "24px 50px 26px",
          borderRadius: 28,
          background: "rgba(10, 13, 30, 0.72)",
          border: `4px solid ${HOOK_GOLD}`,
          boxShadow: `0 20px 60px rgba(0,0,0,0.55), 0 0 36px rgba(245,199,54,0.28)`,
          fontFamily: display,
          fontWeight: 700,
          textTransform: "uppercase",
          textAlign: "center",
          lineHeight: 1.06,
          color: "#ffffff",
          opacity: enter * (1 - exit),
          scale: String(0.92 + 0.08 * enter),
        }}
      >
        {LINES.map((l) => {
          const at = l.word ? lineStart("intro") + markOffset("intro", l.word) - 3 : 6;
          const t = interpolate(frame, [at, at + 9], [0, 1], { ...clamp, easing: easeOut });
          return (
            <div
              key={l.text}
              style={{
                fontSize: l.gold ? 96 : 74,
                letterSpacing: 1,
                marginTop: l.gold ? 10 : 0,
                color: l.gold ? HOOK_GOLD : "#ffffff",
                textShadow: l.gold ? "0 0 28px rgba(245,199,54,0.45)" : undefined,
                opacity: t,
                translate: `0px ${(1 - t) * 14}px`,
              }}
            >
              {l.text}
            </div>
          );
        })}
      </Interactive.Div>
    </div>
  );
};

export const Intro: React.FC = () => {
  const frame = useCurrentFrame();
  const Star = SHOT_COMPONENTS.star;
  const out = interpolate(frame, [INTRO_FRAMES - 12, INTRO_FRAMES], [0, 1], clamp);
  return (
    <AbsoluteFill name="Intro" style={{ background: "#000" }}>
      <AbsoluteFill style={{ opacity: 1 - out }}>
        <Star />
      </AbsoluteFill>
      <HookCard frame={frame} />
    </AbsoluteFill>
  );
};
