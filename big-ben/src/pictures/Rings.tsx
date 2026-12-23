import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { clamp, out } from "../ease";
import { frameAt } from "../timeline";

/** Sound made visible: a flash and two rings leaving the bell. `at` is in seconds within the shot. */
export const Rings: React.FC<{
  at: number;
  x: number;
  y: number;
  size: number;
  strength?: number;
}> = ({ at, x, y, size, strength = 1 }) => {
  const frame = useCurrentFrame() - frameAt(at);
  const { width, height } = useVideoConfig();
  if (frame < 0 || frame > 34) {
    return null;
  }
  const flash = interpolate(frame, [0, 2, 16], [0, 1, 0], clamp) * strength;
  return (
    <svg
      width={width}
      height={height}
      style={{
        position: "absolute",
        overflow: "visible",
        mixBlendMode: "screen",
      }}
    >
      <defs>
        <radialGradient id={`flash${Math.round(at * 100)}`}>
          <stop offset="0" stopColor="#ffdf9a" stopOpacity={0.75} />
          <stop offset="0.4" stopColor="#ff9d3c" stopOpacity={0.25} />
          <stop offset="1" stopColor="#ff8a2a" stopOpacity={0} />
        </radialGradient>
      </defs>
      <circle
        cx={x * width}
        cy={y * height}
        r={size * 1.25}
        fill={`url(#flash${Math.round(at * 100)})`}
        opacity={flash}
      />
      {[0, 6].map((delay) => (
        <circle
          key={delay}
          cx={x * width}
          cy={y * height}
          r={interpolate(
            frame - delay,
            [0, 28],
            [size * 0.55, size * 2.5],
            out,
          )}
          fill="none"
          stroke="#ffd68a"
          strokeWidth={interpolate(frame - delay, [0, 28], [7, 1], clamp)}
          opacity={
            interpolate(frame - delay, [0, 2, 28], [0, 0.5, 0], clamp) *
            strength
          }
        />
      ))}
    </svg>
  );
};
