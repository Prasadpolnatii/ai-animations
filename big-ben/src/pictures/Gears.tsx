import React from "react";
import {
  AbsoluteFill,
  interpolate,
  random,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { clamp, inOut, out } from "../ease";
import { Move, Plate } from "./Plate";

/** The ticks in audio/soundtrack.py: first at 0.25 s, then every 0.9 s. */
const TICKS = [0.25, 1.15, 2.05];
const STEP = 8;

const Dust: React.FC = () => {
  const { fps } = useVideoConfig();
  const t = useCurrentFrame() / fps;
  return (
    <AbsoluteFill style={{ mixBlendMode: "screen" }}>
      {new Array(34).fill(0).map((_, i) => {
        const r = 2 + random(`r${i}`) * 9;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: random(`x${i}`) * 1080 + Math.sin(t * 0.8 + i) * 22,
              top: random(`y${i}`) * 1920 - t * (14 + 22 * random(`v${i}`)),
              width: r,
              height: r,
              borderRadius: "50%",
              backgroundColor: "#ffcf8a",
              filter: `blur(${r / 3}px)`,
              opacity: 0.12 + 0.3 * random(`o${i}`),
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

export const Gears: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames: n } = useVideoConfig();
  const since = TICKS.map((at) => frame - Math.round(at * fps));
  const tick = since.filter((f) => f >= 0).length - 1;
  const image = tick < 0 ? 0 : tick * STEP + Math.min(since[tick], STEP - 1);
  const jolt =
    tick < 0 ? 0 : interpolate(since[tick], [0, 1, 7], [0, 1, 0], clamp);
  return (
    <AbsoluteFill style={{ backgroundColor: "#04060c" }}>
      <Move
        scale={
          interpolate(frame, [0, 26], [1.5, 1.06], out) +
          interpolate(frame, [0, n], [0, 0.09])
        }
        about={[0.45, 0.5]}
        x={jolt * 3}
        y={jolt * -5}
        rotate={interpolate(frame, [0, n], [-1.6, 0.8], inOut)}
      >
        <Plate name={`gears_${String(image).padStart(4, "0")}`} />
      </Move>
      <Dust />
      <AbsoluteFill
        style={{
          backgroundColor: "#ffe6bd",
          opacity: interpolate(frame, [0, 9], [0.95, 0], clamp),
        }}
      />
    </AbsoluteFill>
  );
};
