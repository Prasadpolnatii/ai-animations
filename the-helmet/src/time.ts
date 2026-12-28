import { useCurrentFrame, useVideoConfig } from "remotion";
import score from "./score.json";

/** The moments everything is cut to. Shared with the camera (lens/shots.h) and the sound (audio/soundtrack.py). */
export const M = score.marks;

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** 0 to 1 between two times, eased at both ends. */
export const ramp = (t: number, a: number, b: number) => {
  const x = clamp((t - a) / (b - a));
  return x * x * (3 - 2 * x);
};
export const easeOut = (t: number, a: number, b: number, p = 3) => 1 - (1 - clamp((t - a) / (b - a))) ** p;
/** Fades in at a, holds, fades out by b. */
export const during = (t: number, a: number, b: number, fade = 0.12, out = fade) => ramp(t, a, a + fade) * (1 - ramp(t, b - out, b));

export const useTime = () => useCurrentFrame() / useVideoConfig().fps;
