import timeline from "./data/timeline.json";

export const FPS = timeline.fps;
export const TOTAL_FRAMES = Math.round(timeline.total * FPS);

export type SceneName = keyof typeof timeline.scenes;
export type LineId = (typeof timeline.lines)[number]["id"];

export const lines = timeline.lines;

/** Seconds -> frames. */
export const f = (sec: number) => Math.round(sec * FPS);

export const scene = (name: SceneName) => {
  const [a, b] = timeline.scenes[name];
  return { from: f(a), duration: f(b) - f(a), startSec: a, endSec: b };
};

const line = (id: LineId) => {
  const l = timeline.lines.find((x) => x.id === id);
  if (!l) throw new Error(`No narration line ${id}`);
  return l;
};

export const lineStart = (id: LineId) => line(id).start;
export const lineEnd = (id: LineId) => line(id).start + line(id).duration;

/**
 * Estimated time (absolute seconds) a word is spoken, by character position.
 * Good enough for the TTS test. With the final narration, swap this for real
 * word timestamps from a whisper.cpp transcription (see README).
 */
export const wordAt = (id: LineId, word: string, occurrence = 0) => {
  const l = line(id);
  const text = l.text;
  let idx = -1;
  for (let i = 0; i <= occurrence; i++) {
    idx = text.indexOf(word, idx + 1);
  }
  if (idx < 0) throw new Error(`"${word}" not in ${id}`);
  // TTS leaves ~0.15s lead-in and trails off; map chars onto the voiced part.
  const voiced = l.duration - 0.35;
  return l.start + 0.15 + (idx / text.length) * voiced;
};

/** Frame (relative to a scene start) for an absolute second. */
export const rel = (sceneName: SceneName, sec: number) => f(sec) - scene(sceneName).from;
