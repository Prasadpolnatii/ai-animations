import score from "./score.json";

export const FPS = score.fps;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const GOLD = "#F5C736";

/** Seconds. The soundtrack (audio/soundtrack.py) reads the same file. */
export const SCORE = score;
export type ShotName = keyof typeof score.shots;

export const frameAt = (seconds: number) => Math.round(seconds * FPS);
export const TOTAL = frameAt(score.duration);

/** A shot's place on the film's timeline, in frames. */
export const shot = (name: ShotName) => {
  const [a, b] = score.shots[name];
  return { from: frameAt(a), durationInFrames: frameAt(b) - frameAt(a) };
};

/** The hook's gold words, on the narration. "THIS SOUND" is up from the first frame. */
export const HOOK_WORDS = [
  { text: "HAS", at: 0.85 },
  { text: "HIDDEN", at: 1.29 },
  { text: "WORDS", at: 1.55 },
];
