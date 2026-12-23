import { Easing } from "remotion";

export const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;

export const out = { ...clamp, easing: Easing.bezier(0.16, 1, 0.3, 1) };
export const inOut = { ...clamp, easing: Easing.bezier(0.65, 0, 0.35, 1) };
export const into = { ...clamp, easing: Easing.bezier(0.7, 0, 0.84, 0) };
