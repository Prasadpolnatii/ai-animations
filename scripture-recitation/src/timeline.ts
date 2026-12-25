import verseData from "./verses.json";
import voice from "./voice.json";

export const FPS = 30;
export const WIDTH = 1920;
export const HEIGHT = 1080;
export const INTRO = 4 * FPS;
export const OUTRO = 4 * FPS;
export const FOOTAGE = voice.level.length;
export const TOTAL = INTRO + FOOTAGE + OUTRO;

/** `start` / `end` are seconds in the ORIGINAL recording. */
export type Verse = { start: number; end: number; text: string; ref: string };
export const verses = verseData as Verse[];

export const { level, bands, phrases } = voice;

/** Voice loudness 0..1, averaged over a few frames so the glow breathes instead of flickering. */
export const smoothLevel = (footageFrame: number, radius = 4) => {
  let sum = 0;
  for (let i = -radius; i <= radius; i++) sum += level[footageFrame + i] ?? 0;
  return sum / (radius * 2 + 1);
};
