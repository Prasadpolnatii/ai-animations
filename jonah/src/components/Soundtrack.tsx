import { Audio } from "@remotion/media";
import React from "react";
import { Sequence, interpolate, staticFile } from "remotion";
import narration from "../narration.json";
import { RELEASE_FRAME, SPLASH, SWALLOW_FRAME } from "../story";
import { FPS, OUTRO_START, SCHEDULE, STORM_IN, TIMELINE_OFFSET, beatById } from "../timeline";

// Score: original, synthesised by audio/compose.py.
// Sound effects: a documentary kit made with earshot (Part 1's audio/make_sfx.sh); the opening
// dive's rush and long whoosh (dive-*.wav) made with `earshot make`.
// Narration: ElevenLabs v4 (audio/split_vo.py, audio/level_vo.py).
// Storm and sea sounds (rain, gale, thunder, splash, bubbles, rumble, gulp): made with earshot.

type Line = { beat: number | null; seconds: number };
const LINES = narration as Record<string, Line>;

// When each narration line plays, on the full video's clock (frame 0 = start of the intro)
const VO_LEAD = 3; // frames after its beat begins
export const VO_CUES = Object.entries(LINES).map(([id, l]) => {
  const from =
    id === "intro"
      ? 1
      : id === "outro"
        ? TIMELINE_OFFSET + OUTRO_START + 6
        : TIMELINE_OFFSET + SCHEDULE[l.beat as number].birth + VO_LEAD;
  return { id, from, frames: Math.ceil(l.seconds * FPS) };
});

const FINALE_BLOOM = OUTRO_START + 60; // map-scene frame: the 2.3 billion count lands

// The score dips under the voice (and under the finale bloom) with short ramps.
const RAMP = 6;
const duck = (f: number) => {
  const under = [...VO_CUES.map((c) => [c.from, c.from + c.frames]), [TIMELINE_OFFSET + FINALE_BLOOM, TIMELINE_OFFSET + FINALE_BLOOM + 75]];
  let d = 0;
  for (const [a, b] of under) {
    d = Math.max(d, interpolate(f, [a - RAMP, a, b, b + RAMP * 2], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  }
  return d;
};
export const Score: React.FC = () => (
  <Audio src={staticFile("audio/score.mp3")} volume={(f) => 0.82 - 0.62 * duck(f)} />
);

export const Narration: React.FC = () => (
  <>
    {VO_CUES.map((c) => (
      <Sequence key={c.id} name={`vo ${c.id}`} from={c.from} durationInFrames={c.frames + 4} layout="none">
        <Audio src={staticFile(`audio/vo/${c.id}.wav`)} volume={1} />
      </Sequence>
    ))}
  </>
);

const Sfx: React.FC<{ file: string; from: number; seconds: number; volume: number }> = ({ file, from, seconds, volume }) => (
  <Sequence name={`sfx ${file}`} from={from} durationInFrames={Math.ceil(seconds * FPS)} layout="none">
    <Audio src={staticFile(`audio/sfx/${file}.wav`)} volume={volume} />
  </Sequence>
);

// Four takes of a deep, soft swell of air; `peak` is where each is loudest, so it lands on the
// arrival. Balanced so each landing sits about equally far under the score.
const FLIGHTS = [
  { file: "flight-1", seconds: 1.49, peak: 0.91, volume: 0.143 },
  { file: "flight-2", seconds: 2.11, peak: 0.54, volume: 0.219 },
  { file: "flight-3", seconds: 1.48, peak: 1.02, volume: 0.202 },
  { file: "flight-4", seconds: 1.54, peak: 0.6, volume: 0.234 },
];
const LAND_BEFORE = 0.08;
const BOOMS = ["boom-1", "boom-2", "boom-3"];

// Sound effects on the map scene's clock, derived from the same schedule as the visuals.
// The opening dive: an immediate rush of air, then a long whoosh as the densest clouds fly past.
export const IntroSfx: React.FC = () => (
  <>
    <Sequence name="dive rush" layout="none">
      <Audio src={staticFile("audio/sfx/dive-rush.wav")} volume={0.16} />
    </Sequence>
    <Sequence name="dive whoosh" from={24} layout="none">
      <Audio src={staticFile("audio/sfx/dive-whoosh.wav")} volume={0.2} />
    </Sequence>
  </>
);

export const MapSfx: React.FC = () => {
  let accentCount = 0;
  return (
    <>
      {SCHEDULE.map((b, i) => {
        const flight = FLIGHTS[(i - 1) % FLIGHTS.length];
        const boom = b.accent ? BOOMS[accentCount++ % BOOMS.length] : null;
        return (
          <React.Fragment key={b.index}>
            {i > 0 ? (
              <Sfx
                file={flight.file}
                from={Math.round(b.arrive - (flight.peak + LAND_BEFORE) * FPS)}
                seconds={flight.seconds}
                volume={flight.volume}
              />
            ) : null}
            {b.accent && boom ? (
              <>
                <Sfx file={boom} from={b.arrive} seconds={3.6} volume={0.4} />
                <Sfx file={`bloom-${b.accent}`} from={b.arrive} seconds={4.2} volume={0.39} />
              </>
            ) : null}
          </React.Fragment>
        );
      })}
      <JonahSfx />
      <Sfx file="rise" from={OUTRO_START - Math.round(1.45 * FPS)} seconds={1.5} volume={0.55} />
      <Sfx file="finale-hit" from={OUTRO_START} seconds={4.5} volume={0.5} />
      <Sfx file="bloom-major" from={FINALE_BLOOM} seconds={4.2} volume={1} />
    </>
  );
};

const Fx: React.FC<{ file: string; from: number; volume: number | ((f: number) => number) }> = ({ file, from, volume }) => (
  <Sequence name={`fx ${file}`} from={from} layout="none">
    <Audio src={staticFile(`audio/${file}.wav`)} volume={volume} />
  </Sequence>
);

// The story's own sounds on the globe (the 3D storm insert carries its own rain, gale and thunder)
const JonahSfx: React.FC = () => {
  const storm = beatById("storm").birth;
  const ramp = (a: number, b: number, v: number) => (f: number) => v * interpolate(f, [0, b - a], [0, 1], { extrapolateRight: "clamp" });
  return (
    <>
      {/* the storm rolls in over the ship: rain and wind rising, thunder with the globe's lightning */}
      <Fx file="rain" from={storm - 12} volume={ramp(storm - 12, STORM_IN, 0.5)} />
      <Fx file="wind" from={storm - 12} volume={ramp(storm - 12, STORM_IN, 0.4)} />
      <Fx file="thunder-roll" from={storm + 18} volume={0.45} />
      {/* overboard: the splash on "...and the sea went calm", then the calm (bubbles) */}
      <Fx file="deep-plunge" from={SPLASH - 2} volume={0.85} />
      <Fx file="deep-bubbles" from={SPLASH + 10} volume={0.35} />
      {/* the great fish: a deep rumble as its shadow comes in, a muffled surge and gulp as it breaks the surface */}
      <Fx file="deep-rumble" from={SPLASH + 24} volume={(f) => 0.7 * interpolate(f, [0, 40, 160, 220], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
      <Fx file="deep-gulp" from={SWALLOW_FRAME - 4} volume={0.75} />
      {/* released on dry land */}
      <Fx file="deep-plunge" from={RELEASE_FRAME - 2} volume={0.55} />
    </>
  );
};
