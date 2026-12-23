import { Color, Matrix4, Texture, Vector2 } from "three";

/** One shared set of uniforms, so every surface agrees on time, haze and scan. */
export const U = {
  uTime: { value: 0 },
  uResolution: { value: new Vector2(1920, 1080) },
  uReflection: { value: null as Texture | null },
  uReflectionMatrix: { value: new Matrix4() },
  uHazeLow: { value: new Color(0.105, 0.060, 0.038) },
  uHazeHigh: { value: new Color(0.010, 0.020, 0.044) },
};
