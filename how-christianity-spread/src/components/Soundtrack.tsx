import { Audio } from "@remotion/media";
import React from "react";
import { Sequence, interpolate, staticFile } from "remotion";
import { SFX } from "../scenes";
import { CHAPTERS, FPS, TOTAL_FRAMES, VO_CUES } from "../timeline";

// Narration: the four ElevenLabs v4 takes, split into the 44 scene lines (audio/split_vo.py), each at
// its own place on the timeline. Music: the four Google Flow Music cues (to come). Sound effects:
// earshot (public/audio/sfx), placed in src/scenes.ts.

export const Narration: React.FC = () => (
  <>
    {VO_CUES.map((c) => (
      <Sequence key={c.id} name={`vo ${c.id}`} from={c.from} durationInFrames={c.frames + 4} layout="none">
        <Audio src={staticFile(`audio/vo/${c.id}.wav`)} volume={1} />
      </Sequence>
    ))}
  </>
);

export const Effects: React.FC = () => (
  <>
    {SFX.map((s, i) => (
      <Sequence key={i} name={`sfx ${s.file}`} from={Math.max(0, s.f)} layout="none">
        <Audio src={staticFile(`audio/${s.file}.wav`)} volume={s.volume} />
      </Sequence>
    ))}
  </>
);

// ---------- The score: six Google Flow Music cues, one per chapter ----------
// Each cue starts at its chapter card (the first at frame 0) and crossfades into the next over
// 2.5 s (equal power) inside the next card, where the narration pauses. The finale is placed so its
// own ending lands on the film's last frame. Levels (measured, EBU R128): the narration is -19.2 LUFS,
// the cues -14.0 to -15.7 LUFS. The balance is the Paul film's (its score sits ~9.5 dB under its
// voice and ~3.5 dB over it in the pauses): each cue 10.75 dB under the voice while a line is spoken
// (-29.95 LUFS; 1.25 dB lower than the Paul balance, so the voice leads), rising 14.25 dB in the pauses (the cards, the held shots), so the score is felt.
const db = (d: number) => 10 ** (d / 20);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const XF = Math.round(2.5 * FPS);
const VOICE_LUFS = -19.2;
const UNDER = 10.75;
const LIFT = 14.25;
const CUES = [
  { file: "cue1", lufs: -15.4, seconds: 153.632 }, // Earth to Jerusalem Voyage
  { file: "cue2", lufs: -15.7, seconds: 174.933 }, // Endurance to Gathering
  { file: "cue3", lufs: -15.5, seconds: 171.893 }, // Green Cliffs and Eastward
  { file: "cue4", lufs: -14.9, seconds: 157.056 }, // Silk Road to the Fall
  { file: "cue5", lufs: -15.3, seconds: 165.323 }, // Ocean Sunrise to New Continent
  { file: "cue6", lufs: -14.0, seconds: 178.368 }, // World in View Finale
];
// where each cue starts and ends on the film: its chapter card (crossfades start 3 frames in)
const starts = [0, ...CHAPTERS.slice(1).map((c) => c.card + 3)];
const SEGMENTS = CUES.map((c, k) => {
  const from = starts[k];
  const end = k + 1 < starts.length ? starts[k + 1] + XF : TOTAL_FRAMES;
  const len = end - from;
  // the finale: line its ending up with the film's end
  const trim = k === CUES.length - 1 ? Math.max(0, Math.round(c.seconds * FPS) - len) : 0;
  return { ...c, from, end, len, trim, fadeIn: k > 0, fadeOut: k + 1 < CUES.length };
});

// The narration's stretches (lines closer than 1.2 s are one stretch), for the ducking
const STRETCHES: [number, number][] = [];
for (const c of VO_CUES) {
  const last = STRETCHES[STRETCHES.length - 1];
  if (last && c.from - last[1] < 36) last[1] = c.from + c.frames;
  else STRETCHES.push([c.from, c.from + c.frames]);
}
// 1 while the voice speaks (8-frame attack before a line, 18-frame release after), 0 in the pauses
const speaking = (f: number) => {
  let d = 0;
  for (const [a, b] of STRETCHES) {
    if (f < a - 10 || f > b + 20) continue;
    d = Math.max(d, interpolate(f, [a - 8, a, b, b + 18], [0, 1, 1, 0], clamp));
  }
  return d;
};

export const Score: React.FC = () => (
  <>
    {SEGMENTS.map((sg) => (
      <Sequence key={sg.file} name={`music ${sg.file}`} from={sg.from} durationInFrames={sg.len} layout="none">
        <Audio
          src={staticFile(`audio/music/${sg.file}.flac`)}
          trimBefore={sg.trim}
          volume={(f) => {
            const fin = sg.fadeIn ? Math.sin((Math.PI / 2) * Math.min(1, f / XF)) : 1;
            const fout = sg.fadeOut ? Math.cos((Math.PI / 2) * Math.min(1, Math.max(0, (f - (sg.len - XF)) / XF))) : interpolate(f, [sg.len - 45, sg.len], [1, 0], clamp);
            const under = VOICE_LUFS - UNDER - sg.lufs; // dB: the cue UNDER dB under the voice
            const gain = under + LIFT * (1 - speaking(sg.from + f));
            return db(gain) * fin * fout;
          }}
        />
      </Sequence>
    ))}
  </>
);
