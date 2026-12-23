import React from "react";
import { AbsoluteFill, Sequence } from "remotion";
import { shot, type ShotName } from "../timeline";
import { Bells } from "./Bells";
import { City } from "./City";
import { Gears } from "./Gears";
import { Page } from "./Page";
import { Parliament } from "./Parliament";
import { Plaque } from "./Plaque";
import { Strike } from "./Strike";

const SHOTS: [ShotName, React.FC][] = [
  ["city", City],
  ["gears", Gears],
  ["plaque", Plaque],
  ["bells", Bells],
  ["page", Page],
  ["parliament", Parliament],
  ["strike", Strike],
];

/** Shots 2-7 without words. Rendered first, then graded like shot 1 (scripts/grade.sh). */
export const Pictures: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "black" }}>
    {SHOTS.map(([name, Shot]) => (
      <Sequence
        key={name}
        name={name}
        {...shot(name)}
        from={shot(name).from - shot("city").from}
      >
        <Shot />
      </Sequence>
    ))}
  </AbsoluteFill>
);
