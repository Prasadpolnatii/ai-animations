import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { C, F } from "../theme";
import { clamp, easeOut } from "../components/primitives";

/** Main title, landing on the last word of the cold open. Duration = enclosing Sequence. */
export const TitleCard: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  const bg = interpolate(f, [0, 8], [0, 1], clamp);
  const a = interpolate(f, [6, 24], [0, 1], { ...clamp, easing: easeOut });
  const b = interpolate(f, [dur - 18, dur], [1, 0], clamp);
  const sub = interpolate(f, [22, 40], [0, 1], { ...clamp, easing: easeOut });
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", background: `rgba(8,7,6,${Math.min(bg, b)})` }}>
      <div style={{ textAlign: "center", opacity: Math.min(a, b) }}>
        <div style={{ fontFamily: F.serif, fontWeight: 600, fontSize: 128, color: C.ink, letterSpacing: 1, lineHeight: 1, scale: String(1.04 - 0.04 * a) }}>
          Israel's Enemies Wrote These
        </div>
        <div style={{ height: 2, width: 220 * sub, background: C.brass, margin: "36px auto 30px" }} />
        <div style={{ fontFamily: F.serifItalic, fontStyle: "italic", fontSize: 66, color: C.brass, opacity: sub }}>— and Israel wrote back</div>
      </div>
    </AbsoluteFill>
  );
};
