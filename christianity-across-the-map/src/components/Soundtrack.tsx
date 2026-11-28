import { Audio } from "@remotion/media";
import React from "react";
import { Sequence, staticFile } from "remotion";
import { OUTRO_START, SCHEDULE } from "../timeline";

// All audio is original and synthesised by audio/compose.py.

// The score runs on the full video's clock (frame 0 = start of the intro).
export const Score: React.FC = () => <Audio src={staticFile("audio/score.mp3")} volume={0.82} />;

const Sfx: React.FC<{ name: string; from: number; frames: number; volume: number }> = ({ name, from, frames, volume }) => (
  <Sequence name={`sfx ${name}`} from={from} durationInFrames={frames} layout="none">
    <Audio src={staticFile(`audio/${name}.wav`)} volume={volume} />
  </Sequence>
);

const WHOOSH_VOLUME = 0.18; // about -5 dB from the first cut
const WHOOSH_VARIANTS = 4;

// Sound effects on the map scene's clock, derived from the same schedule as the visuals.
// Routine hops get only a quiet whoosh; turning points (accent beats) add a soft chime
// and a sub-boom.
export const MapSfx: React.FC = () => (
  <>
    {SCHEDULE.map((b, i) => (
      <React.Fragment key={b.index}>
        {i > 0 ? (
          <Sfx name={`whoosh-${i % WHOOSH_VARIANTS}`} from={b.travelStart} frames={32} volume={WHOOSH_VOLUME} />
        ) : null}
        {b.accent ? (
          <>
            <Sfx name="chime" from={b.birth} frames={72} volume={0.3} />
            <Sfx name="boom" from={b.birth} frames={66} volume={0.3} />
          </>
        ) : null}
      </React.Fragment>
    ))}
    {/* The 2.3 billion finale */}
    <Sfx name="riser" from={OUTRO_START - 54} frames={54} volume={0.35} />
    <Sfx name="boom" from={OUTRO_START} frames={66} volume={0.38} />
    <Sfx name="chime" from={OUTRO_START + 60} frames={72} volume={0.3} />
    <Sfx name="pop" from={OUTRO_START + 116} frames={8} volume={0.45} />
  </>
);
