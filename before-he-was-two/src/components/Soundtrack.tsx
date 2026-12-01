import { Audio } from "@remotion/media";
import React from "react";
import { Sequence, interpolate, staticFile } from "remotion";
import { FPS, SCHEDULE, SHOTS, TIMELINE_OFFSET, TOTAL_FRAMES, VO_CUES, markFrame } from "../timeline";
import narrationTe from "../narration-te.json";

// Narration: ElevenLabs v4 (audio/split_vo.py, audio/level_vo.py); Telugu with REMOTION_LANG=te.
// Music: two Google Flow Music tracks ("Silent Hills", "Flight by Night"), crossfading on Herod's
// order; they go in public/audio/music/ when supplied (MUSIC below). Sound effects: earshot.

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

// The Flow tracks, when supplied: { file, from (composition frame), trim (track frame), until }
const XF = TIMELINE_OFFSET + (SCHEDULE.find((b) => b.id === "herod")?.birth ?? 0);
export const MUSIC: { file: string; from: number; trim: number; until: number }[] = [];
export const Score: React.FC = () => (
  <>
    {MUSIC.map((m, i) => (
      <Sequence key={m.file} name={`music ${m.file}`} from={m.from} durationInFrames={m.until - m.from} layout="none">
        <Audio
          src={staticFile(`audio/music/${m.file}`)}
          trimBefore={m.trim}
          volume={(f) => {
            const g = f + m.from;
            const fadeIn = i === 0 ? interpolate(g, [0, 8], [0, 1], clamp) : interpolate(g, [XF, XF + 75], [0, 1], clamp);
            const fadeOut = i === 0 ? interpolate(g, [XF, XF + 75], [1, 0], clamp) : interpolate(g, [TOTAL_FRAMES - 45, TOTAL_FRAMES - 2], [1, 0], clamp);
            return db(-2) * db(-13 * duck(g)) * fadeIn * fadeOut;
          }}
        />
      </Sequence>
    ))}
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
  herodium: [["amb/night-crickets", 0.18], ["amb/fire-camp", 0.08]],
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
    {SCHEDULE.filter((b) => b.journey).map((b, i) => {
      const fl = FLIGHTS[i % FLIGHTS.length];
      return <Sfx key={b.id} file={fl.file} from={Math.round(b.arrive - (fl.peak + 0.08) * FPS)} volume={fl.volume} />;
    })}
  </>
);
