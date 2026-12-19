import { Easing } from "remotion";
import tl from "../data/episode_timeline.json";
import wordsJson from "../data/words.json";

/**
 * Episode timing. Every time here is in SECONDS, local to a chapter.
 * Beats come from the narration audio, words from whisper.cpp alignment
 * (scripts/align_words.mjs), so animations land exactly on spoken words.
 */
export const FPS = tl.fps;
export const F = (sec: number) => Math.round(sec * FPS);

type Word = { w: string; s: number; e: number };
const WORDS = wordsJson as unknown as Record<string, { dur: number; words: Word[] }>;

export type ChapterId = "c0" | "c1" | "c2" | "c3" | "c4" | "c5" | "c6" | "c7";
export type ChapterInfo = (typeof tl.chapters)[number];

export const CHAPTERS = tl.chapters as ChapterInfo[];
export const chapter = (id: ChapterId) => {
  const c = CHAPTERS.find((x) => x.id === id);
  if (!c) throw new Error(`No chapter ${id}`);
  return c;
};

const beatInfo = (id: string) => {
  const c = CHAPTERS.find((x) => id.startsWith(`${x.id}_`));
  const b = c?.beats.find((x) => x.id === id);
  if (!b) throw new Error(`No beat ${id}`);
  return b;
};

/** A narration beat: start / end / duration (chapter seconds). */
export const B = (id: string) => {
  const b = beatInfo(id);
  return { start: b.start, end: b.start + b.dur, dur: b.dur };
};

const norm = (s: string) => s.toLowerCase().replace(/[’]/g, "'").replace(/[^a-z0-9']/g, "");

const findWord = (beat: string, word: string, occurrence: number) => {
  const list = WORDS[beat]?.words;
  const b = beatInfo(beat);
  const target = word.split(/\s+/).map(norm);
  if (!list) {
    // No alignment yet: estimate from position in the text (keeps previews working).
    return null;
  }
  let seen = 0;
  for (let i = 0; i < list.length; i++) {
    if (target.every((t, k) => list[i + k] && norm(list[i + k].w) === t)) {
      if (seen === occurrence) return { s: b.start + list[i].s, e: b.start + list[i + target.length - 1].e };
      seen++;
    }
  }
  throw new Error(`"${word}" (#${occurrence}) not found in ${beat}`);
};

/** When a word (or phrase) starts being spoken, in chapter seconds. */
export const W = (beat: string, word: string, occurrence = 0) => {
  const r = findWord(beat, word, occurrence);
  return r ? r.s : B(beat).start + B(beat).dur * 0.5;
};
/** When a word (or phrase) has finished being spoken. */
export const WE = (beat: string, word: string, occurrence = 0) => {
  const r = findWord(beat, word, occurrence);
  return r ? r.e : B(beat).start + B(beat).dur * 0.6;
};
/** All aligned words of a beat (chapter seconds) — for kinetic captions. */
export const wordsOf = (beat: string) => {
  const b = beatInfo(beat);
  return (WORDS[beat]?.words ?? []).map((w) => ({ w: w.w, s: b.start + w.s, e: b.start + w.e }));
};

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const EASE = Easing.bezier(0.33, 0, 0.2, 1);
/** 0..1 progress of an animation starting at `at` (s) lasting `dur` (s). */
export const prog = (t: number, at: number, dur: number, easing: (x: number) => number = EASE) =>
  easing(clamp01((t - at) / Math.max(1e-6, dur)));
/** Fade in at `a`, out at `b`. */
export const window01 = (t: number, a: number, b: number, fade = 0.35) =>
  Math.min(prog(t, a, fade), 1 - prog(t, b - fade, fade));
