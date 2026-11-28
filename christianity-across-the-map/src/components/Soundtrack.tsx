import { Audio } from "@remotion/media";
import React from "react";
import { Sequence, interpolate, staticFile } from "remotion";
import { FPS, OUTRO_START, SCHEDULE, TIMELINE_OFFSET } from "../timeline";

// Score: original, synthesised by audio/compose.py.
// Sound effects: a documentary kit made with earshot (audio/make_sfx.sh), chosen by listening.

// The score runs on the full video's clock (frame 0 = start of the intro).
// It ducks about 4 dB while the finale bloom rings, so the bloom is heard over the outro choir.
const FINALE_BLOOM = OUTRO_START + 60; // map-scene frame: the 2.3 billion count lands
const DUCK = TIMELINE_OFFSET + FINALE_BLOOM; // the same moment on the score's clock
export const Score: React.FC = () => (
  <Audio
    src={staticFile("audio/score.mp3")}
    volume={(f) =>
      interpolate(f, [DUCK - 6, DUCK + 2, DUCK + 75, DUCK + 105], [0.82, 0.5, 0.5, 0.82], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    }
  />
);

const Sfx: React.FC<{ file: string; from: number; seconds: number; volume: number }> = ({ file, from, seconds, volume }) => (
  <Sequence name={`sfx ${file}`} from={from} durationInFrames={Math.ceil(seconds * FPS)} layout="none">
    <Audio src={staticFile(`audio/sfx/${file}.wav`)} volume={volume} />
  </Sequence>
);

// Four takes of a deep, soft swell of air. `peak` is where each is loudest, so it can be
// started early and peak as the camera lands. On average about 5 dB under the previous
// whoosh; per take, balanced so each landing sits equally far (about 14 dB) under the score.
const FLIGHTS = [
  { file: "flight-1", seconds: 1.49, peak: 0.91, volume: 0.143 },
  { file: "flight-2", seconds: 2.11, peak: 0.54, volume: 0.219 },
  { file: "flight-3", seconds: 1.48, peak: 1.02, volume: 0.202 },
  { file: "flight-4", seconds: 1.54, peak: 0.6, volume: 0.234 },
];
const LAND_BEFORE = 0.08; // the swell peaks just before the arrival frame
const BOOMS = ["boom-1", "boom-2", "boom-3"];

// Sound effects on the map scene's clock, derived from the same schedule as the visuals.
export const MapSfx: React.FC = () => {
  let accentCount = 0;
  return (
    <>
      {SCHEDULE.map((b, i) => {
        const flight = FLIGHTS[(i - 1) % FLIGHTS.length];
        const boom = b.accent ? BOOMS[accentCount++ % BOOMS.length] : null;
        // AD 637 sits under the score's dark swell, which masks a quieter hit; there is headroom there.
        const boomVolume = b.year === 637 ? 0.8 : 0.5;
        return (
          <React.Fragment key={b.index}>
            {i > 0 ? (
              <Sfx
                file={flight.file}
                from={Math.round(b.birth - (flight.peak + LAND_BEFORE) * FPS)}
                seconds={flight.seconds}
                volume={flight.volume}
              />
            ) : null}
            {b.accent && boom ? (
              <>
                <Sfx file={boom} from={b.birth} seconds={3.6} volume={boomVolume} />
                <Sfx file={`bloom-${b.accent}`} from={b.birth} seconds={4.2} volume={0.39} />
              </>
            ) : null}
          </React.Fragment>
        );
      })}
      {/* The 2.3 billion finale: a breath of air into a wide, dark hit, then the bloom as the count lands */}
      <Sfx file="rise" from={OUTRO_START - Math.round(1.45 * FPS)} seconds={1.5} volume={0.55} />
      <Sfx file="finale-hit" from={OUTRO_START} seconds={4.5} volume={0.7} />
      {/* full level, with the score ducked under it (see Score) */}
      <Sfx file="bloom-major" from={FINALE_BLOOM} seconds={4.2} volume={1} />
    </>
  );
};
