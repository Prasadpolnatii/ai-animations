import React from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { clamp, into, out } from "../ease";
import { frameAt, SCORE } from "../timeline";
import { info, Move, Plate } from "./Plate";
import { Rain } from "./Rain";
import { Rings } from "./Rings";

const rest = info("strike_rest") as {
  tip?: [number, number];
  centre?: [number, number];
};
const tip = rest.tip ?? [0.5, 0.35];
const HIT = SCORE.strike - SCORE.shots.strike[0];

/** The minute hand lands on XII with the first stroke of Big Ben. */
export const Strike: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames: n } = useVideoConfig();
  const t = frame / fps;
  const k = frame - frameAt(HIT) + 1;
  const shake = k < 1 ? 0 : interpolate(k, [1, 2, 20], [0, 1, 0], clamp);
  const wobble = Math.sin(k * 2.1) * shake;
  // the last moments fall towards the hand, where the film begins
  const loop = interpolate(frame, [n - 15, n], [0, 1], into);
  return (
    <AbsoluteFill style={{ backgroundColor: "#03060d" }}>
      <Move
        scale={
          interpolate(t, [0, HIT], [1.0, 1.27], clamp) +
          interpolate(k, [1, 5, 60], [0, 0.05, 0.03], out) +
          loop * 0.9
        }
        about={[tip[0], tip[1]]}
        x={wobble * 7}
        y={wobble * -5 + 40}
      >
        <Plate name="strike_rest" />
        {k >= 1 ? <Plate name={`strike_${Math.min(k, 10)}`} /> : null}
        <Rings at={HIT} x={tip[0]} y={tip[1]} size={230} />
        <Rings
          at={HIT + 0.35}
          x={tip[0]}
          y={tip[1]}
          size={300}
          strength={0.6}
        />
      </Move>
      <Rain strength={0.9} />
    </AbsoluteFill>
  );
};
