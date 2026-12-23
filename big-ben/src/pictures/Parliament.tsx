import React from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { clamp, inOut } from "../ease";
import { SCORE } from "../timeline";
import { info, Plate } from "./Plate";
import { Rain } from "./Rain";
import { Rings } from "./Rings";

const TALL = 2.48;
const dial = (info("parliament").dial ?? [0.62, 0.2, 0]) as [
  number,
  number,
  number,
];
const START = SCORE.shots.parliament[0];

/** From the lit windows, where they argue, up the tower to the bells. */
export const Parliament: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames: n } = useVideoConfig();
  const t = frame / fps;
  const up = interpolate(t, [0.35, 3.2], [0, 1], inOut);
  const creep = interpolate(frame, [0, n], [0, 1]);
  const zoom = interpolate(up, [0, 1], [1.5, 1.16]) + creep * 0.06;
  // the point of the picture that sits in the middle of the frame
  const look = [
    interpolate(up, [0, 1], [0.32, dial[0] - 0.02]),
    interpolate(up, [0, 1], [0.8, dial[1] + 0.035]),
  ];
  const w = 1080 * zoom;
  const h = w * TALL;
  const left = Math.min(0, Math.max(1080 - w, 540 - look[0] * w));
  const top = Math.min(0, Math.max(1920 - h, 900 - look[1] * h));
  return (
    <AbsoluteFill style={{ backgroundColor: "#03060d" }}>
      <div
        style={{
          position: "absolute",
          left: -120,
          width: 1320,
          height: 2900,
          top: -900 + up * 420,
        }}
      >
        <Plate name="sky" />
      </div>
      <div style={{ position: "absolute", left, top, width: w, height: h }}>
        <Plate name="parliament" />
      </div>
      {/* the bells, far above the voices */}
      {[37.6, 38.25, 38.9].map((at) => (
        <Rings
          key={at}
          at={at - START}
          x={(left + dial[0] * w) / 1080}
          y={(top + (dial[1] - 0.075) * h) / 1920}
          size={130}
          strength={0.55}
        />
      ))}
      <Rain strength={interpolate(t, [0, 0.2], [0.6, 1], clamp)} />
    </AbsoluteFill>
  );
};
