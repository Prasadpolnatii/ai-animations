import React from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { clamp, out } from "../ease";
import { SCORE } from "../timeline";
import { info, Move, Plate } from "./Plate";

const corners = (info("page_ink").key ?? [
  [0.1, 0.55],
  [0.9, 0.45],
]) as [number, number][];
const [x0, x1] = [corners[0][0], corners[1][0]];
const y0 = corners[1][1];
const y1 = corners[0][1];
const mid = (y0 + y1) / 2;
const START = SCORE.shots.page[0];

/** Psalm 37:31. The last words turn to gold as they are read. */
export const Page: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames: n } = useVideoConfig();
  const t = frame / fps;
  const flicker = 0.97 + 0.02 * Math.sin(t * 13) + 0.015 * Math.sin(t * 31);
  // the words run over two lines: "none of his steps" / "shall slide."
  const line = (from: number, to: number) =>
    interpolate(t + START, [from, to], [x0 - 0.12, x1 + 0.12], clamp) * 100;
  const sweep = (edge: number) =>
    `linear-gradient(90deg, black ${edge - 8}%, transparent ${edge + 4}%)`;
  return (
    <AbsoluteFill style={{ backgroundColor: "black" }}>
      <Move
        scale={interpolate(frame, [0, n], [1.0, 1.13], clamp)}
        about={[(x0 + x1) / 2, mid]}
        y={interpolate(frame, [0, n * 0.75], [150, 20], out)}
        rotate={interpolate(frame, [0, n], [-0.8, 0.6])}
      >
        <Plate name="page_ink" style={{ opacity: flicker }} />
        <AbsoluteFill
          style={{
            clipPath: `inset(0 0 ${(1 - mid) * 100}% 0)`,
            maskImage: sweep(line(31.7, 33.0)),
          }}
        >
          <Plate name="page_gold" />
        </AbsoluteFill>
        <AbsoluteFill
          style={{
            clipPath: `inset(${mid * 100}% 0 0 0)`,
            maskImage: sweep(line(32.95, 33.9)),
          }}
        >
          <Plate name="page_gold" />
        </AbsoluteFill>
      </Move>
      <AbsoluteFill
        style={{
          backgroundColor: "black",
          opacity: interpolate(frame, [0, 12], [1, 0], clamp),
        }}
      />
    </AbsoluteFill>
  );
};
