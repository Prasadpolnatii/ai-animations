// Everything in the film is a pure function of the frame number.
export const FPS = 30;
export const DURATION = 20 * FPS;
export const WIDTH = 1920;
export const HEIGHT = 1080;

/** Seconds. One continuous camera move, four beats. */
export const SHOTS = {
  drop: [0, 4],
  street: [4, 10],
  scan: [10, 15],
  blackout: [15, 20],
} as const;

/** Scene clock at frame 0, local time: 22:47:06. */
export const CLOCK_START = 22 * 3600 + 47 * 60 + 6;
