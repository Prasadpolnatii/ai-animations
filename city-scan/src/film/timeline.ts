// Everything in the film is a pure function of time. Nothing here reads a clock.
export const FPS = 30;
export const DURATION = 20 * FPS;
export const WIDTH = 1920;
export const HEIGHT = 1080;

/** Scene clock at frame 0, local time: 22:47:06. */
export const CLOCK_START = 22 * 3600 + 47 * 60 + 6;

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const NEVER = 1e5;

/** Radius of the burning ring that builds the city, in meters from the landmark. */
export const revealRadius = (t: number) => (t < 0.45 ? 0 : t > 4.7 ? NEVER : 3900 * Math.pow((t - 0.45) / 3.8, 1.65));

/** Cyan radar sweep. */
export const SCAN = [11.15, 14.5] as const;
export const scanRadius = (t: number) => (t < SCAN[0] ? -NEVER : 2500 * Math.pow(clamp01((t - SCAN[0]) / (SCAN[1] - SCAN[0])), 1.12));
export const scanStrength = (t: number) => smooth(SCAN[0], SCAN[0] + 0.12, t) * (1 - smooth(SCAN[1] - 0.5, SCAN[1] + 0.1, t));

/** The blackout closes in on the landmark. Outside this radius the grid is dead. */
export const BLACKOUT = [15.35, 16.95] as const;
export const powerRadius = (t: number) => {
  if (t < BLACKOUT[0]) return NEVER;
  const u = clamp01((t - BLACKOUT[0]) / (BLACKOUT[1] - BLACKOUT[0]));
  return u >= 1 ? -NEVER : 2700 * Math.pow(1 - u, 1.35);
};
/** The landmark goes last, floor by floor, from the street up. */
export const heroDarkHeight = (t: number) => (t < 16.75 ? -10 : 470 * Math.pow(clamp01((t - 16.75) / 0.75), 1.2));
export const moonlight = (t: number) => smooth(15.6, 17.4, t);

/** How long the shutter stays open, as a part of one frame. Shorter on the street, so it stays readable. */
export const shutterAt = (t: number) => 0.85 - 0.5 * smooth(4.7, 5.5, t) * (1 - smooth(8.9, 9.6, t));

/** Cloud cover at the start: 1 = white-out. */
export const cloudVeil = (t: number) => 1 - smooth(0.25, 1.75, t);

const GLITCHES: [start: number, length: number, amount: number][] = [
  [4.05, 0.2, 0.8],
  [9.3, 0.17, 0.7],
  [11.1, 0.16, 0.6],
  [15.3, 0.27, 1],
  [18.72, 0.2, 0.75],
];
export const glitchAt = (t: number) =>
  GLITCHES.reduce((s, [a, len, amt]) => (t >= a && t < a + len ? Math.max(s, amt * (1 - (t - a) / len)) : s), 0);
