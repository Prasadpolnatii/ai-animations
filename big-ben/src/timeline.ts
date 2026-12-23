export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const GOLD = "#F5C736";

/** Shot 1, the hook. All times in seconds. */
export const HOOK = {
  duration: 4,
  /** Bell strokes: keep in step with shot01() in audio/bells.py. */
  notes: [0.1, 0.8, 1.5, 2.2],
  /** One word of the prayer per bell stroke. Shown too blurred to read until scene 4. */
  hidden: ["All", "through", "this", "hour"],
  /** Gold words, on the narration (audio/voice.py). "THIS SOUND" is up from the first frame. */
  spoken: [
    { text: "HAS", at: 1.46 },
    { text: "HIDDEN", at: 1.7 },
    { text: "WORDS", at: 2.1 },
  ],
} as const;
