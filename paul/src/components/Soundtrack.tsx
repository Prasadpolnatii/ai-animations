import { Audio } from "@remotion/media";
import React from "react";
import { Sequence, interpolate, staticFile } from "remotion";
import { LIGHT_FRAME, QUAKE_FRAME, VIPER_FRAME, FIRE_FROM, FIRE_TO } from "../story";
import {
  FPS,
  OUTRO_START,
  SCHEDULE,
  STORM_IN,
  TIMELINE_OFFSET,
  TOTAL_FRAMES,
  VO_CUES,
  WRECK_OUT,
  beatById,
  lineStart,
  markFrame,
} from "../timeline";
import narration from "../narration.json";
import narrationTe from "../narration-te.json";

// Narration language: English (default) or Telugu (REMOTION_LANG=te), for YouTube's multi-language
// audio. The picture and its timing never change; a Telugu line starts on its English line's beat
// (or right after the previous Telugu line), as placed by audio/place_vo_te.py in narration-te.json.
const LANG = process.env.REMOTION_LANG === "te" ? "te" : "en";
type TeLine = { from: number; seconds: number; boost?: number[] };
const TE = narrationTe as Record<string, TeLine>;
const CUES =
  LANG === "te"
    ? Object.entries(TE).map(([id, l]) => ({ id, from: l.from, frames: Math.ceil(l.seconds * FPS) }))
    : VO_CUES;
const VO_DIR = LANG === "te" ? "audio/vo-te" : "audio/vo";

// Music: two Google Flow Music tracks (supplied). "Reverent D Minor Underscore" from the cold open
// through the arrest; a 2.5 s crossfade on "Next stop: Rome" into "Storm and Resolution", placed so
// its driving climax runs under the grain ship, the storm and the wreck, its swell (2:19) lands on
// "Rome, at last" and its soft violin-and-guitar resolution (2:32) starts with "One man".
// Sound effects: made with earshot. Narration: ElevenLabs v4 (audio/split_vo.py, audio/level_vo.py).

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const db = (d: number) => 10 ** (d / 20);

// ---------- Narration ----------
export const Narration: React.FC = () => (
  <>
    {CUES.map((c) => (
      <Sequence key={c.id} name={`vo ${c.id}`} from={c.from} durationInFrames={c.frames + 4} layout="none">
        <Audio src={staticFile(`${VO_DIR}/${c.id}.wav`)} volume={1} />
      </Sequence>
    ))}
  </>
);

// ---------- Music ----------
// The crossfade: from "Next stop: Rome" to just after the grain-ship line starts
const XF_START = TIMELINE_OFFSET + markFrame("b09", "next");
const XF_END = XF_START + Math.round(2.5 * FPS);
// Where "Storm and Resolution" sits: its swell (2:19.0) on "Rome, at last"
const SWELL_AT = 139.0;
const STORM_TRACK_OFFSET = SWELL_AT - lineStart("b13") / FPS; // track seconds = video seconds + this
const STORM_TRACK_FROM = Math.round((XF_START / FPS + STORM_TRACK_OFFSET) * FPS); // track frame at the crossfade

// The music dips under the voice. Lines closer than ~1.2 s are one stretch, so the score doesn't
// pump up in every breath; it comes back up in the longer gaps.
const MERGE = 36;
const DOWN = 8;
const UP = 16;
const under: [number, number][] = [];
for (const c of CUES) {
  const lastU = under[under.length - 1];
  if (lastU && c.from - lastU[1] < MERGE) lastU[1] = c.from + c.frames;
  else under.push([c.from, c.from + c.frames]);
}
const duck = (f: number) => {
  let d = 0;
  for (const [a, b] of under) d = Math.max(d, interpolate(f, [a - DOWN, a, b, b + UP], [0, 1, 1, 0], clamp));
  return d;
};
// The whispered "Every hope of being saved was gone": the storm music dips further under it
const vo = narration as Record<string, { boost?: number[] }>;
const whisperOf = (from: number, boost?: number[]) => [from + Math.round((boost?.[0] ?? 0) * FPS), from + Math.round((boost?.[1] ?? 0) * FPS)];
const WHISPER = LANG === "te" && TE.b10 ? whisperOf(TE.b10.from, TE.b10.boost) : whisperOf(lineStart("b10"), vo.b10.boost);
const whisperDip = (f: number) => interpolate(f, [WHISPER[0] - 10, WHISPER[0], WHISPER[1], WHISPER[1] + 12], [0, 1, 1, 0], clamp);

const REVERENT_GAIN = db(-2); // the underscore between lines
const REVERENT_DUCK = -13; // dB under the voice
const STORM_GAIN = db(-1.5);
const STORM_DUCK = -10; // dB under the voice: the climax should still be felt
const END_FADE = 45;

export const Score: React.FC = () => (
  <>
    <Sequence name="music: Reverent D Minor Underscore" durationInFrames={XF_END + 2} layout="none">
      <Audio
        src={staticFile("audio/music/reverent.wav")}
        volume={(f) =>
          REVERENT_GAIN *
          db(REVERENT_DUCK * duck(f)) *
          interpolate(f, [0, 8], [0, 1], clamp) *
          interpolate(f, [XF_START, XF_END], [1, 0], { ...clamp, easing: (t) => Math.sin((t * Math.PI) / 2) })
        }
      />
    </Sequence>
    <Sequence name="music: Storm and Resolution" from={XF_START} layout="none">
      <Audio
        src={staticFile("audio/music/storm-resolution.wav")}
        trimBefore={STORM_TRACK_FROM}
        volume={(f) => {
          const g = f + XF_START; // composition frame
          return (
            STORM_GAIN *
            db(STORM_DUCK * duck(g) - 5 * whisperDip(g)) *
            interpolate(g, [XF_START, XF_END], [0, 1], { ...clamp, easing: (t) => Math.sin((t * Math.PI) / 2) }) *
            interpolate(g, [TOTAL_FRAMES - END_FADE, TOTAL_FRAMES - 2], [1, 0], clamp)
          );
        }}
      />
    </Sequence>
  </>
);

// ---------- Sound effects ----------
const Sfx: React.FC<{ file: string; from: number; volume: number | ((f: number) => number); frames?: number }> = ({ file, from, volume, frames }) => (
  <Sequence name={`sfx ${file}`} from={from} durationInFrames={frames} layout="none">
    <Audio src={staticFile(`audio/${file}.wav`)} volume={volume} />
  </Sequence>
);

// Soft swells of air under the routes as they land; `peak` is where each is loudest
const FLIGHTS = [
  { file: "sfx/flight-1", peak: 0.91, volume: 0.13 },
  { file: "sfx/flight-2", peak: 0.54, volume: 0.2 },
  { file: "sfx/flight-3", peak: 1.02, volume: 0.18 },
  { file: "sfx/flight-4", peak: 0.6, volume: 0.21 },
];
const ACCENTS: Record<string, "major" | "minor"> = { antioch: "minor", europe: "major", rome: "major" };

export const IntroSfx: React.FC = () => (
  <>
    <Sfx file="sfx/dive-rush" from={0} volume={0.14} />
    <Sfx file="sfx/dive-whoosh" from={40} volume={0.18} />
  </>
);

// On the map scene's clock
export const MapSfx: React.FC = () => {
  const stormBeat = beatById("storm").birth;
  const ramp = (len: number, v: number) => (f: number) => v * interpolate(f, [0, len], [0, 1], clamp);
  const stoned = markFrame("b04", "stoned");
  return (
    <>
      {SCHEDULE.filter((b) => b.journey && b.index > 0).map((b, i) => {
        const fl = FLIGHTS[i % FLIGHTS.length];
        return <Sfx key={b.id} file={fl.file} from={Math.round(b.arrive - (fl.peak + 0.08) * FPS)} volume={fl.volume} />;
      })}
      {SCHEDULE.filter((b) => ACCENTS[b.id]).map((b) => (
        <Sfx key={`bloom-${b.id}`} file={`sfx/bloom-${ACCENTS[b.id]}`} from={b.arrive} volume={0.3} />
      ))}
      {/* the Damascus road: a swell into the light, a deep shimmering boom */}
      <Sfx file="sfx/light-swell" from={LIGHT_FRAME - Math.round(1.55 * FPS)} volume={0.32} />
      <Sfx file="sfx/light-gong" from={LIGHT_FRAME} volume={0.3} frames={Math.round(5 * FPS)} />
      {/* Lystra: stones */}
      <Sfx file="sfx/rock-1" from={stoned} volume={0.42} />
      <Sfx file="sfx/rock-2" from={stoned + 9} volume={0.36} />
      <Sfx file="sfx/rock-1" from={stoned + 19} volume={0.26} />
      {/* Philippi: the earthquake */}
      <Sfx file="sfx/quake" from={QUAKE_FRAME - 4} volume={(f) => 0.55 * interpolate(f, [0, 6, 70, 105], [0, 1, 1, 0], clamp)} />
      <Sfx file="deep-rumble" from={QUAKE_FRAME - 2} volume={(f) => 0.45 * interpolate(f, [0, 10, 60, 100], [0, 1, 1, 0], clamp)} frames={105} />
      {/* the storm rolls in over the ship (the 3D shot carries its own gale and thunder) */}
      <Sfx file="rain" from={stormBeat - 8} volume={ramp(STORM_IN - stormBeat, 0.42)} frames={STORM_IN - stormBeat + 14} />
      <Sfx file="wind" from={stormBeat - 8} volume={ramp(STORM_IN - stormBeat, 0.36)} frames={STORM_IN - stormBeat + 14} />
      <Sfx file="thunder-roll" from={stormBeat + 12} volume={0.4} />
      {/* Malta: surf after the wreck, then the fire on the beach and the viper */}
      <Sfx file="sfx/surf" from={WRECK_OUT - 6} volume={(f) => 0.32 * interpolate(f, [0, 10, 120, 175], [0, 1, 1, 0], clamp)} />
      <Sfx file="sfx/fire" from={FIRE_FROM} volume={(f) => 0.3 * interpolate(f, [0, 20, FIRE_TO - FIRE_FROM - 30, FIRE_TO - FIRE_FROM], [0, 1, 1, 0], clamp)} frames={FIRE_TO - FIRE_FROM} />
      <Sfx file="sfx/hiss" from={VIPER_FRAME - 4} volume={0.22} />
      {/* the 3D wreck's own sound is in WreckShot; a last breath of air into the outro */}
      <Sfx file="sfx/rise" from={OUTRO_START - Math.round(1.45 * FPS)} volume={0.22} />
    </>
  );
};
