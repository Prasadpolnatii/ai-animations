import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { clamp, out } from "../ease";
import { frameAt, GOLD } from "../timeline";

/** One word of the prayer. Blurred until its bell; `lands` tiles appear with the bell, still blurred. */
export const Tile: React.FC<{
  text: string;
  at: number;
  reveal: boolean;
  size: number;
}> = ({ text, at, reveal, size }) => {
  const f = useCurrentFrame() - frameAt(at);
  const pop = interpolate(
    f,
    [-1, 1, 9],
    reveal ? [1, 1.16, 1] : [1.35, 1.2, 1],
    out,
  );
  const blur = reveal
    ? interpolate(f, [-1, 3], [size * 0.24, 0], clamp)
    : interpolate(f, [0, 10], [20, 12], clamp);
  return (
    <div
      style={{
        padding: `${size * 0.26}px ${size * 0.44}px ${size * 0.3}px`,
        borderRadius: size * 0.32,
        backgroundColor: "rgba(5,9,20,0.86)",
        border: `3px solid ${reveal && f < 0 ? "rgba(245,199,54,0.45)" : GOLD}`,
        boxShadow: `0 10px 34px rgba(0,0,0,0.55), 0 0 ${f < 0 ? 0 : interpolate(f, [0, 18], [80, 14], clamp)}px rgba(245,199,54,0.65)`,
        opacity: reveal ? 1 : interpolate(f, [-1, 1], [0, 1], clamp),
        scale: pop,
      }}
    >
      <span
        style={{
          display: "inline-block",
          color:
            reveal && f >= 0
              ? interpolate(f, [0, 20], [0, 1], clamp) < 1
                ? "#ffe08a"
                : "#fff3d6"
              : "#ffe9b0",
          filter: blur > 0.1 ? `blur(${blur}px)` : undefined,
        }}
      >
        {text}
      </span>
    </div>
  );
};
