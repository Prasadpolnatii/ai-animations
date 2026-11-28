import { Audio } from "@remotion/media";
import React from "react";
import { Sequence, staticFile } from "remotion";
import { OUTRO_START, SCHEDULE } from "../timeline";

// All audio is original and synthesised by audio/compose.py.

// The score runs on the full video's clock (frame 0 = start of the intro).
export const Score: React.FC = () => <Audio src={staticFile("audio/score.mp3")} volume={0.7} />;

const Sfx: React.FC<{ name: string; from: number; frames: number; volume: number }> = ({ name, from, frames, volume }) => (
  <Sequence name={`sfx ${name}`} from={from} durationInFrames={frames} layout="none">
    <Audio src={staticFile(`audio/${name}.wav`)} volume={volume} />
  </Sequence>
);

// Sound effects on the map scene's clock, derived from the same schedule as the visuals.
export const MapSfx: React.FC = () => (
  <>
    {SCHEDULE.map((b, i) => (
      <React.Fragment key={b.index}>
        {/* camera flight */}
        {i > 0 ? <Sfx name="whoosh" from={b.travelStart} frames={27} volume={0.32} /> : null}
        {/* arrival: a chime walking up the D major pentatonic */}
        <Sfx name={`chime-${i % 5}`} from={b.birth} frames={54} volume={0.4} />
        {/* turning points land with weight */}
        {b.major ? <Sfx name="boom" from={b.birth} frames={66} volume={0.34} /> : null}
      </React.Fragment>
    ))}
    {/* into the outro */}
    <Sfx name="riser" from={OUTRO_START - 54} frames={54} volume={0.35} />
    <Sfx name="boom" from={OUTRO_START} frames={66} volume={0.45} />
    <Sfx name="pop" from={OUTRO_START + 60} frames={8} volume={0.5} />
    <Sfx name="pop" from={OUTRO_START + 116} frames={8} volume={0.6} />
  </>
);
