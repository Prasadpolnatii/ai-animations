import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";

/** Slowly drifting soft color with film grain, so it never looks flat. */
export const Gradient: React.FC<{ colors: string[]; seed?: number }> = ({
  colors: [base, light, deep, glow],
  seed = 0,
}) => {
  const frame = useCurrentFrame();
  const t = frame / 26 + seed;
  const at = (x: number, y: number, ax: number, ay: number, k: number) =>
    `${x + ax * Math.sin(t * k + seed)}% ${y + ay * Math.cos(t * k * 0.8)}%`;
  return (
    <AbsoluteFill style={{ backgroundColor: base }}>
      <AbsoluteFill
        style={{
          backgroundImage: [
            `radial-gradient(ellipse 48% 62% at ${at(76, 18, 14, 12, 1)}, ${glow} 0%, ${glow}00 72%)`,
            `radial-gradient(ellipse 66% 78% at ${at(18, 88, 12, 10, 0.8)}, ${deep} 0%, ${deep}00 74%)`,
            `radial-gradient(ellipse 62% 70% at ${at(88, 82, 14, 14, 1.2)}, ${light} 0%, ${light}00 74%)`,
          ].join(","),
        }}
      />
      <Img
        src={staticFile("noise.png")}
        style={{
          position: "absolute",
          width: 2400,
          height: 1350,
          left: -((frame * 97) % 480),
          top: -((frame * 61) % 270),
          mixBlendMode: "overlay",
          opacity: 0.2,
        }}
      />
    </AbsoluteFill>
  );
};
