import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";

export type Ripple = { at: number; x: number; y: number; strength?: number };

const GAP = 64;
const SPEED = 30; // px per frame

/** A field of dots. Every landing sends a wave through it. */
export const DotGrid: React.FC<{
  color: string;
  accent: string;
  ripples: Ripple[];
  opacity?: number;
}> = ({ color, accent, ripples, opacity = 0.16 }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const active = ripples.filter((r) => frame >= r.at && frame - r.at < 60);
  const dots: React.ReactNode[] = [];
  for (let gy = GAP / 2; gy < height; gy += GAP) {
    for (let gx = GAP / 2; gx < width; gx += GAP) {
      let amp = 0;
      let dx = 0;
      let dy = 0;
      for (const r of active) {
        const age = frame - r.at;
        const d = Math.hypot(gx - r.x, gy - r.y) || 1;
        const a =
          Math.exp(-(((d - age * SPEED) / 85) ** 2)) *
          Math.exp(-age / 16) *
          (r.strength ?? 1);
        amp += a;
        dx += ((gx - r.x) / d) * a * 20;
        dy += ((gy - r.y) / d) * a * 20;
      }
      const lit = Math.min(1, amp);
      dots.push(
        <circle
          key={`${gx}-${gy}`}
          cx={gx + dx}
          cy={gy + dy}
          r={2.6 + lit * 7}
          fill={lit > 0.06 ? accent : color}
          opacity={opacity + lit * (0.85 - opacity)}
        />,
      );
    }
  }
  return (
    <svg
      width={width}
      height={height}
      style={{ position: "absolute", inset: 0 }}
    >
      {dots}
    </svg>
  );
};
