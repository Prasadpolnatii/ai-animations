import React from "react";
import { AbsoluteFill, random, useCurrentFrame } from "remotion";
import { HEIGHT, WIDTH } from "../timeline";

const MOTES = new Array(46).fill(0).map((_, i) => ({
  x: random(`x${i}`) * WIDTH,
  y: random(`y${i}`) * HEIGHT,
  r: 1.5 + random(`r${i}`) * 3.5,
  speed: 0.35 + random(`s${i}`) * 0.9,
  phase: random(`p${i}`) * Math.PI * 2,
}));

/** Night-blue sanctuary with slow light rays and gold dust rising from the Bible. */
export const Backdrop: React.FC<{ glow: number }> = ({ glow }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill
      style={{
        background:
          "radial-gradient(ellipse at 50% 108%, #5a3416 0%, #2a1a35 34%, #10132c 68%, #080a1b 100%)",
      }}
    >
      <svg width={WIDTH} height={HEIGHT} style={{ position: "absolute" }}>
        <defs>
          <linearGradient id="ray" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#ffd98a" stopOpacity="0.34" />
            <stop offset="1" stopColor="#ffd98a" stopOpacity="0" />
          </linearGradient>
        </defs>
        {new Array(13).fill(0).map((_, i) => (
          <path
            key={i}
            d="M -10 0 L -85 -1500 L 85 -1500 L 10 0 Z"
            fill="url(#ray)"
            opacity={
              (0.32 + 0.5 * glow) *
              (0.55 + 0.45 * Math.sin(frame / 48 + i * 1.7))
            }
            transform={`translate(${WIDTH / 2} ${HEIGHT + 60}) rotate(${(i - 6) * 14 + 3 * Math.sin(frame / 110 + i)})`}
          />
        ))}
        {MOTES.map((m, i) => {
          const y = HEIGHT - ((HEIGHT - m.y + frame * m.speed) % HEIGHT);
          return (
            <circle
              key={i}
              cx={m.x + 22 * Math.sin(frame / 60 + m.phase)}
              cy={y}
              r={m.r}
              fill="#ffe2a0"
              opacity={
                (0.25 + 0.5 * glow) *
                (0.5 + 0.5 * Math.sin(frame / 22 + m.phase)) *
                Math.min(1, y / 260)
              }
            />
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};
