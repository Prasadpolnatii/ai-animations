import React from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { clamp } from "../ease";
import { frameAt, SCORE } from "../timeline";
import { info, Move, Plate } from "./Plate";
import { Rings } from "./Rings";

const START = SCORE.shots.bells[0];
/** Frames before the note that the hammer starts to lift, and how many pictures its stroke has. */
const HIT = 5;
const FRAMES = 9;
const SIZE: Record<string, number> = {
  "G#4": 150,
  "F#4": 160,
  E4: 125,
  B3: 150,
};

const cuts = [0, ...SCORE.phrases.slice(1).map((p) => p.at[0] - START - 0.42)];

export const Bells: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames: n } = useVideoConfig();
  const t = frame / fps;
  const phrase = cuts.filter((c) => t >= c).length - 1;
  const view = phrase % 2 === 0 ? "a" : "b";
  const a = cuts[phrase];
  const b = cuts[phrase + 1] ?? n / fps;
  const p = interpolate(t, [a, b], [0, 1], clamp);
  const notes = SCORE.phrases.flatMap((ph) =>
    ph.notes.map((note, i) => ({ note, at: ph.at[i] - START })),
  );
  const bells = (info(`bells_${view}_rest`).bells ?? {}) as Record<
    string,
    [number, number, number]
  >;
  const kick = Math.max(
    0,
    ...notes.map(({ at }) => {
      const f = frame - frameAt(at);
      return f < 0 ? 0 : interpolate(f, [0, 1, 9], [0, 1, 0], clamp);
    }),
  );
  const zoom = [
    [1.08, 1.2],
    [1.08, 1.22],
    [1.32, 1.14],
    [1.1, 1.36],
  ][phrase];
  return (
    <AbsoluteFill style={{ backgroundColor: "#04060c" }}>
      <Move
        scale={interpolate(p, [0, 1], zoom) + kick * 0.008}
        about={[0.5, 0.42]}
        x={interpolate(p, [0, 1], phrase % 2 ? [22, -22] : [-10, 10])}
        y={-88 - kick * 4}
        rotate={interpolate(p, [0, 1], phrase % 2 ? [0.6, -0.6] : [-0.5, 0.5])}
      >
        <Plate name={`bells_${view}_rest`} />
        {notes.map(({ note, at }) => {
          const k = frame - frameAt(at) + HIT;
          return k >= 0 && k < FRAMES ? (
            <Plate
              key={at}
              name={`bells_${view}_${note.replace("#", "s")}_${k}`}
            />
          ) : null;
        })}
        {notes.map(({ note, at }) =>
          bells[note] && at >= a - 0.01 && at < b ? (
            <Rings
              key={at}
              at={at}
              x={bells[note][0]}
              y={bells[note][1]}
              size={SIZE[note]}
            />
          ) : null,
        )}
      </Move>
    </AbsoluteFill>
  );
};
