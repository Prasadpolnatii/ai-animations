import React from "react";
import { AbsoluteFill } from "remotion";
import { chapter } from "../data";
import { fAt } from "../lib/cues";
import { C } from "../theme";
import { Shot } from "./primitives";

type PhraseOpts = { nth?: number; edge?: "start" | "end"; token?: number };
/** Frame of a spoken phrase, relative to the start of the current shot. */
export type Rel = (phrase: string, o?: PhraseOpts) => number;

export type ShotSpec = {
  /** spoken phrase that starts the shot (0 = chapter start) */
  at: string | 0;
  nth?: number;
  name: string;
  fadeIn?: number;
  render: (r: Rel, len: number) => React.ReactNode;
};

/**
 * A chapter as a list of shots, each starting on a spoken phrase from words.json.
 * A shot runs until the next one starts (the last one until the chapter ends + a short tail).
 */
export const ScriptedScene: React.FC<{ id: string; shots: ShotSpec[] }> = ({ id, shots }) => {
  const ch = chapter(id);
  const end = ch.end.frame - ch.frame;
  const starts = shots.map((s) => (s.at === 0 ? 0 : fAt(ch.frame, id, s.at, { nth: s.nth })));
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg }}>
      {shots.map((s, i) => {
        const from = starts[i];
        const to = i + 1 < shots.length ? starts[i + 1] : end + 30;
        const r: Rel = (p, o) => fAt(ch.frame, id, p, o) - from;
        return (
          <Shot key={i} name={s.name} from={from} to={to} fadeIn={s.fadeIn ?? (i === 0 ? 20 : 15)}>
            {s.render(r, to - from)}
          </Shot>
        );
      })}
    </AbsoluteFill>
  );
};
