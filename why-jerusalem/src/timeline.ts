import timeline from "./data/timeline.json";
import WORDS from "./data/words.json";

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
 * Absolute time (s) a word or phrase starts being spoken in a line, from the
 * whisper.cpp word alignment of the narration (scripts/align_words.mjs).
 */
const norm = (w: string) => w.toLowerCase().replace(/[’]/g, "'").replace(/[^a-z0-9']/g, "");
export const wordAt = (id: LineId, word: string, occurrence = 0) => {
  const l = line(id);
  const list = (WORDS as Record<string, { words: { w: string; s: number }[] }>)[(l as { beat: string }).beat]?.words;
  if (!list) throw new Error(`No word timings for ${id}; run scripts/align_words.mjs`);
  const target = word.split(/\s+/).map(norm);
  let seen = 0;
  for (let i = 0; i < list.length; i++) {
    if (target.every((t, k) => list[i + k] && norm(list[i + k].w) === t)) {
      if (seen === occurrence) return l.start + list[i].s;
      seen++;
    }
  }
  throw new Error(`"${word}" not in ${id}`);
};

/** Frame (relative to a scene start) for an absolute second. */
export const rel = (sceneName: SceneName, sec: number) => f(sec) - scene(sceneName).from;
