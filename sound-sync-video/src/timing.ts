/**
 * THE TIMING FILE. Text, animation and sound all read from here, so moving a
 * number moves all three together and they can never drift apart.
 *
 * All times are in frames at 30 fps (1 frame = 33 ms).
 * The music runs at 120 bpm, which makes one beat exactly 15 frames.
 */
export const FPS = 30;
export const BEAT = 15;
export const DURATION = 30 * BEAT; // 15 seconds

// ---------- scenes ----------

export const SCENES = {
  intro: { from: 0, duration: 90 },
  reveal: { from: 90, duration: 60 },
  type: { from: 150, duration: 30 },
  shape: { from: 180, duration: 30 },
  ship: { from: 210, duration: 30 },
  words: { from: 240, duration: 105 },
  outro: { from: 345, duration: 105 },
} as const;

// ---------- spoken lines ----------

type Line = {
  /** File in public/voice. Set to null for a line without a voice. */
  voice: string | null;
  /** Frame at which the first word is spoken. */
  at: number;
  /** Each word, and how many frames after `at` it is spoken. */
  words: { text: string; at: number }[];
};

const line = (voice: string | null, at: number, words: [string, number][]) =>
  ({
    voice,
    at,
    words: words.map(([text, offset]) => ({ text, at: offset })),
  }) satisfies Line;

export const LINES = {
  intro: line("1-intro", 15, [
    ["Your", 0],
    ["ideas", 6],
    ["move", 26],
    ["fast", 33],
  ]),
  // "Meet" sits in the silence, so "Tempo" lands exactly on the big hit.
  meet: line("2-meet", 83, [
    ["Meet", 0],
    ["Tempo", 7],
  ]),
  type: line("3-type", 150, [
    ["Type", 0],
    ["it.", 8],
  ]),
  shape: line("4-shape", 180, [
    ["Shape", 0],
    ["it.", 9],
  ]),
  ship: line("5-ship", 210, [
    ["Ship", 0],
    ["it.", 9],
  ]),
  words: line("6-every", 255, [
    ["Every", 0],
    ["word", 12],
    ["lands,", 19],
    ["right", 40],
    ["on", 49],
    ["time", 55],
  ]),
  tempo: line("7-tempo", 345, [["Tempo", 0]]),
  feel: line("8-feel", 372, [
    ["Feel", 0],
    ["every", 17],
    ["beat.", 29],
  ]),
};

export type LineId = keyof typeof LINES;

/** The words of a line, timed from the start of the given scene. */
export const wordsIn = (id: LineId, scene: keyof typeof SCENES) =>
  LINES[id].words.map((w) => ({
    text: w.text,
    at: LINES[id].at + w.at - SCENES[scene].from,
  }));

// ---------- moments shared by picture and sound ----------

export const MOMENTS = {
  introDrop: 7, // the ball first touches down
  introPeriod: 58, // ...and becomes the full stop
  collapse: 64, // the sentence starts being pulled in
  silence: 82, // everything stops
  revealPeriod: 105,
  keys: [0, 2, 4, 6, 8, 10, 12, 14].map((f) => SCENES.type.from + f),
  morphs: [189, 199],
  click: 220,
  launch: 225,
  wordsPeriod: 319,
  leap: 328, // the ball jumps out of frame
  wordsSilence: 338,
  heartbeats: [420, 435], // the ball keeps beating as the music fades
};

// ---------- sound cues ----------

export type Cue = {
  /** File in public/sfx, without ".wav". */
  sfx: string;
  at: number;
  volume: number;
  /** Fade out so the sound is gone by this frame. */
  until?: number;
};

/** One rising note per word, on the frame the word is spoken. */
const plucks = (id: LineId, notes: number[], volume: number): Cue[] =>
  LINES[id].words.map((w, i) => ({
    sfx: `pluck-${notes[i % notes.length]}`,
    at: LINES[id].at + w.at,
    volume,
  }));

const beats = (from: number, to: number): Cue[] => {
  const cues: Cue[] = [];
  const cuts = Object.values(SCENES).map((scene) => scene.from as number);
  for (let f = from; f < to; f += BEAT) {
    // A cut already has its own hit, and two at once would distort.
    if (!cuts.includes(f)) cues.push({ sfx: "kick", at: f, volume: 0.45 });
    cues.push({ sfx: "hat", at: f + 8, volume: 0.13 });
  }
  return cues;
};

export const CUES: Cue[] = [
  // Intro: hushed chord, a note per word, then a riser into silence.
  { sfx: "chord-intro", at: 0, volume: 0.5, until: MOMENTS.silence },
  { sfx: "pop", at: MOMENTS.introDrop, volume: 0.45 },
  ...plucks("intro", [1, 2, 4, 5], 0.42),
  { sfx: "whoosh", at: LINES.intro.at + 28, volume: 0.35 },
  { sfx: "pluck-6", at: MOMENTS.introPeriod, volume: 0.35 },
  { sfx: "riser", at: MOMENTS.silence - 30, volume: 0.6 },

  // Reveal: the big hit.
  { sfx: "impact", at: SCENES.reveal.from, volume: 0.6 },
  { sfx: "chord-reveal", at: SCENES.reveal.from, volume: 0.8, until: 152 },
  { sfx: "sparkle", at: SCENES.reveal.from + 2, volume: 0.22 },
  { sfx: "pop", at: MOMENTS.revealPeriod, volume: 0.42 },
  ...beats(SCENES.reveal.from + BEAT, SCENES.words.from),

  // Three fast cuts. A whoosh peaks 5 frames in, so it starts 5 frames early.
  { sfx: "chord-cuts", at: SCENES.type.from, volume: 0.8, until: 240 },
  ...[SCENES.type.from, SCENES.shape.from, SCENES.ship.from].flatMap((at) => [
    { sfx: "whoosh", at: at - 5, volume: 0.45 },
    { sfx: "cut-hit", at, volume: 0.5 },
  ]),
  ...MOMENTS.keys.map((at, i) => ({
    sfx: `key-${(i % 4) + 1}`,
    at,
    volume: 0.5,
  })),
  ...MOMENTS.morphs.map((at, i) => ({
    sfx: i ? "pluck-5" : "pluck-3",
    at,
    volume: 0.45,
  })),
  { sfx: "click", at: MOMENTS.click, volume: 0.6 },
  { sfx: "send", at: MOMENTS.launch - 2, volume: 0.45 },
  { sfx: "whoosh-soft", at: MOMENTS.launch, volume: 0.5 },

  // Words: nearly silent, so every landing is heard.
  { sfx: "chord-dark", at: SCENES.words.from, volume: 0.42, until: 338 },
  ...plucks("words", [1, 2, 4, 3, 5, 6], 0.5),
  { sfx: "pop", at: MOMENTS.wordsPeriod, volume: 0.35 },
  { sfx: "whoosh-soft", at: MOMENTS.leap - 3, volume: 0.3 },
  { sfx: "riser", at: MOMENTS.wordsSilence - 30, volume: 0.6 },

  // Outro: second hit, resolved chord, and it rings out.
  { sfx: "impact", at: SCENES.outro.from, volume: 0.6 },
  { sfx: "chord-final", at: SCENES.outro.from, volume: 0.85, until: DURATION },
  { sfx: "sparkle", at: SCENES.outro.from + 3, volume: 0.25 },
  ...plucks("feel", [3, 4, 6], 0.45),
  { sfx: "kick", at: LINES.feel.at, volume: 0.35 },
  { sfx: "kick", at: LINES.feel.at + 17, volume: 0.35 },
  { sfx: "kick", at: LINES.feel.at + 29, volume: 0.55 },
  ...MOMENTS.heartbeats.map((at, i) => ({
    sfx: "kick",
    at,
    volume: i ? 0.25 : 0.4,
  })),
  { sfx: "sparkle", at: LINES.feel.at + 30, volume: 0.14, until: DURATION },
];
