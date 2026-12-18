import React from "react";
import { Audio } from "@remotion/media";
import { Sequence, staticFile } from "remotion";

export type SfxName =
  | "whoosh_short" | "whoosh_long" | "paper" | "paper_long" | "marker" | "marker_long" | "pop" | "type"
  | "thud" | "boom" | "braam" | "riser" | "tick" | "projector" | "heartbeat" | "stamp"
  | "rm_whoosh" | "rm_page-turn" | "rm_shutter-old" | "rm_whip";

/** A sound effect placed at a frame (relative to the enclosing Sequence). */
export const Sfx: React.FC<{ name: SfxName; at: number; volume?: number; durationInFrames?: number }> = ({
  name, at, volume = 1, durationInFrames,
}) => (
  <Sequence from={Math.max(0, Math.round(at))} durationInFrames={durationInFrames} layout="none" name={`sfx:${name}`}>
    <Audio src={staticFile(`sfx/${name}.wav`)} volume={volume} />
  </Sequence>
);
