import { Audio } from "@remotion/media";
import React from "react";
import { Sequence, interpolate, staticFile } from "remotion";
import { FPS, SCHEDULE, SHOTS, TIMELINE_OFFSET, TOTAL_FRAMES, VO_CUES, markFrame } from "../timeline";
import narration from "../narration.json";
import narrationTe from "../narration-te.json";

// Narration: ElevenLabs v4 (audio/split_vo.py, audio/level_vo.py); Telugu with REMOTION_LANG=te.
// Music: two Google Flow Music tracks (Score below). Sound effects and ambience: earshot (the Flow
// video clips are muted, so each shot's world comes from these).

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const db = (d: number) => 10 ** (d / 20);

const LANG = process.env.REMOTION_LANG === "te" ? "te" : "en";
type TeLine = { from: number; seconds: number };
const TE = narrationTe as Record<string, TeLine>;
const CUES =
  LANG === "te" ? Object.entries(TE).map(([id, l]) => ({ id, from: l.from, frames: Math.ceil(l.seconds * FPS) })) : VO_CUES;
const VO_DIR = LANG === "te" ? "audio/vo-te" : "audio/vo";

export const Narration: React.FC = () => (
  <>
    {CUES.map((c) => (
      <Sequence key={c.id} name={`vo ${c.id}`} from={c.from} durationInFrames={c.frames + 4} layout="none">
        <Audio src={staticFile(`${VO_DIR}/${c.id}.wav`)} volume={1} />
      </Sequence>
    ))}
  </>
);

// Music dips under the voice (lines closer than ~1.2 s are one stretch)
const under: [number, number][] = [];
for (const c of CUES) {
  const last = under[under.length - 1];
  if (last && c.from - last[1] < 36) last[1] = c.from + c.frames;
  else under.push([c.from, c.from + c.frames]);
}
const duck = (f: number) => {
  let d = 0;
  for (const [a, b] of under) d = Math.max(d, interpolate(f, [a - 8, a, b, b + 16], [0, 1, 1, 0], clamp));
  return d;
};

// The two Google Flow Music tracks. "Star of Bethlehem Underscore" from the cold open to Herod's
// order; there a 2.5 s equal-power crossfade into "Flight to Egypt and Sunrise", placed so its
// swell (112.0 s into the track) lands on the sunrise over the pyramids and its soft ending starts
// with the outro.
const XF = TIMELINE_OFFSET + (SCHEDULE.find((b) => b.id === "herod")?.birth ?? 0);
const XF_END = XF + Math.round(2.5 * FPS);
const SWELL_AT = 112.0;
const SUNRISE = TIMELINE_OFFSET + (SHOTS.find((s) => s.id === "pyramids")?.from ?? 0) + 8; // the shot, in from black
const FLIGHT_TRACK_FROM = Math.round((SWELL_AT * FPS - (SUNRISE - XF))); // track frame at the crossfade
const vo = narration as Record<string, { boost?: number[] }>;
// The whispered "they left that night" and "running for their lives": the music dips further under them
const WHISPERS = LANG === "te" ? [] : ["b10", "b11"].map((id) => {
  const f = VO_CUES.find((c) => c.id === id)!.from;
  const b = vo[id].boost ?? [0, 0];
  return [f + Math.round(b[0] * FPS), f + Math.round(b[1] * FPS)];
});
const whisperDip = (f: number) => Math.max(0, ...WHISPERS.map(([a, b]) => interpolate(f, [a - 10, a, b, b + 12], [0, 1, 1, 0], clamp)));
const power = (t: number) => Math.sin((t * Math.PI) / 2);

export const Score: React.FC = () => (
  <>
    <Sequence name="music: Star of Bethlehem Underscore" durationInFrames={XF_END + 2} layout="none">
      <Audio
        src={staticFile("audio/music/star-of-bethlehem.wav")}
        volume={(f) =>
          db(-2) *
          db(-13 * duck(f)) *
          interpolate(f, [0, 8], [0, 1], clamp) *
          Math.cos((interpolate(f, [XF, XF_END], [0, 1], clamp) * Math.PI) / 2)
        }
      />
    </Sequence>
    <Sequence name="music: Flight to Egypt and Sunrise" from={XF} layout="none">
      <Audio
        src={staticFile("audio/music/flight-sunrise.wav")}
        trimBefore={FLIGHT_TRACK_FROM}
        volume={(f) => {
          const g = f + XF;
          return (
            db(-4.5) *
            db(-11 * duck(g) - 4 * whisperDip(g)) *
            interpolate(g, [XF, XF_END], [0, 1], { ...clamp, easing: power }) *
            interpolate(g, [TOTAL_FRAMES - 45, TOTAL_FRAMES - 2], [1, 0], clamp)
          );
        }}
      />
    </Sequence>
  </>
);

const Sfx: React.FC<{ file: string; from: number; volume: number | ((f: number) => number); frames?: number }> = ({ file, from, volume, frames }) => (
  <Sequence name={`sfx ${file}`} from={from} durationInFrames={frames} layout="none">
    <Audio src={staticFile(`audio/${file}.wav`)} volume={volume} />
  </Sequence>
);

// Each 3D shot's world: an ambience bed (earshot) that fades in and out with the shot, plus accents
const BEDS: Record<string, [string, number][]> = {
  dusk: [["amb/wind-open", 0.2]],
  house: [["amb/fire-camp", 0.07]],
  shepherds: [["amb/night-crickets", 0.16], ["amb/fire-camp", 0.22]],
  caravan: [["amb/wind-open", 0.22]],
  temple: [["amb/forest-morning", 0.14], ["amb/wind-open", 0.08]],
  herodium: [["amb/night-crickets", 0.18], ["amb/fire-camp", 0.08]],
  order: [["amb/night-crickets", 0.14], ["amb/wind-open", 0.1]],
  gifts: [["amb/fire-camp", 0.1]],
  flight: [["amb/night-crickets", 0.15], ["amb/wind-open", 0.14]],
  pyramids: [["amb/forest-morning", 0.12], ["amb/wind-open", 0.1]],
};
const ShotSfx: React.FC = () => {
  const blaze = markFrame("b04", "then") + Math.round(0.27 * FPS);
  const shot = (id: string) => SHOTS.find((s) => s.id === id)!;
  return (
    <>
      {SHOTS.flatMap((s) =>
        (BEDS[s.id] ?? []).map(([file, v]) => (
          <Sfx
            key={`${s.id}-${file}`}
            file={file}
            from={s.from}
            frames={s.to - s.from}
            volume={(f) => v * interpolate(f, [0, 14, s.to - s.from - 14, s.to - s.from], [0, 1, 1, 0], clamp)}
          />
        )),
      )}
      <Sfx file="amb/sheep-bleat" from={markFrame("b03", "house") + 6} volume={0.2} />
      <Sfx file="amb/sheep-bleat" from={shot("shepherds").from + 40} volume={0.16} />
      <Sfx file="sfx/light-swell" from={blaze - Math.round(1.55 * FPS)} volume={0.28} />
      <Sfx file="sfx/light-gong" from={blaze} volume={0.22} frames={Math.round(5 * FPS)} />
      <Sfx file="amb/owl-hoot" from={shot("herodium").from + 70} volume={0.14} />
      {/* the two doves crossing the Temple's upper facade (they enter the clip at ~1.0 s of the
          source, 1.18 s at 0.85x; the flap peaks 0.53 s into the sound), Herod's anger (a drum),
          an owl over the town */}
      <Sfx file="sfx/wings" from={shot("temple").from + Math.round(0.75 * FPS)} volume={0.2} />
      <Sfx file="sfx/wings" from={shot("temple").from + Math.round(1.95 * FPS)} volume={0.14} />
      <Sfx file="sfx/drum" from={markFrame("b10", "furious") - 2} volume={0.34} />
      <Sfx file="amb/owl-hoot" from={markFrame("b10", "but") - 20} volume={0.1} />
    </>
  );
};

export const IntroSfx: React.FC = () => (
  <>
    <Sfx file="sfx/light-swell" from={0} volume={0.18} />
    <Sfx file="amb/night-crickets" from={0} frames={TIMELINE_OFFSET} volume={(f) => 0.1 * interpolate(f, [0, 20, TIMELINE_OFFSET - 30, TIMELINE_OFFSET], [0, 1, 1, 0], clamp)} />
  </>
);

const FLIGHTS = [
  { file: "sfx/flight-1", peak: 0.91, volume: 0.13 },
  { file: "sfx/flight-2", peak: 0.54, volume: 0.2 },
  { file: "sfx/flight-3", peak: 1.02, volume: 0.18 },
];
// On the map scene's clock
export const MapSfx: React.FC = () => (
  <>
    <ShotSfx />
    <Sfx file="sfx/dive-whoosh" from={0} volume={0.18} />
    {SCHEDULE.filter((b) => b.journey && !b.shot).map((b, i) => {
      const fl = FLIGHTS[i % FLIGHTS.length];
      return <Sfx key={b.id} file={fl.file} from={Math.round(b.arrive - (fl.peak + 0.08) * FPS)} volume={fl.volume} />;
    })}
  </>
);
