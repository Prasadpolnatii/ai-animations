import React from "react";
import { COLORS } from "../theme";

/** `y` is the surface the ball lands on. */
export type Landing = {
  at: number;
  x: number;
  y: number;
  size?: number;
  /** How high the ball jumps to get here. */
  hop?: number;
};

const SIZE = 46;
const MAX_HOP = 13;

/** Where the ball is at a frame. It arrives at each landing exactly on time. */
export const ballAt = (frame: number, landings: Landing[]) => {
  const nextIndex = landings.findIndex((l) => frame < l.at);
  const last = landings[(nextIndex === -1 ? landings.length : nextIndex) - 1];
  const next = nextIndex === -1 ? undefined : landings[nextIndex];
  const since = last ? frame - last.at : Infinity;
  const squash = last
    ? 0.42 * Math.exp(-since * 0.42) * Math.cos(since * 0.95)
    : 0;

  if (!next) {
    return { x: last.x, y: last.y, size: last.size ?? SIZE, squash };
  }
  if (!last) {
    // First entrance: fall in from above.
    const p = Math.max(0, 1 - (next.at - frame) / 9);
    const y = next.y - (1 - p * p) * (next.y + 100);
    return { x: next.x, y, size: next.size ?? SIZE, squash: -0.25 * p };
  }
  const hop = Math.min(next.at - last.at, MAX_HOP);
  const p = Math.max(0, (frame - (next.at - hop)) / hop);
  const height =
    next.hop ?? Math.min(210, 60 + Math.abs(next.x - last.x) * 0.3);
  const a = last.size ?? SIZE;
  const b = next.size ?? SIZE;
  return {
    x: last.x + (next.x - last.x) * p,
    y: last.y + (next.y - last.y) * p - height * 4 * p * (1 - p),
    size: a + (b - a) * p,
    // Stretch while moving, squash on contact.
    squash: p > 0 ? -0.22 * Math.abs(2 * p - 1) : squash,
  };
};

export const Ball: React.FC<{
  x: number;
  y: number;
  size: number;
  squash?: number;
  color?: string;
}> = ({ x, y, size, squash = 0, color = COLORS.ball }) => (
  <div
    style={{
      position: "absolute",
      left: x - size / 2,
      top: y - size,
      width: size,
      height: size,
      borderRadius: "50%",
      backgroundColor: color,
      transformOrigin: "50% 100%",
      scale: `${1 + squash * 0.7} ${1 - squash}`,
    }}
  />
);
