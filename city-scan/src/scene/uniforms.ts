import { Matrix4, Texture, Vector2, Vector3 } from "three";
import { NORMAL, RIGHT, TARGET, WINDOW } from "../film/target";
import { heroDarkHeight, moonlight, powerRadius, revealRadius, scanRadius, scanStrength } from "../film/timeline";

/** One shared set of uniforms, so every surface agrees on time, haze, scan and power. */
export const U = {
  uTime: { value: 0 },
  uResolution: { value: new Vector2(1920, 1080) },
  uReflection: { value: null as Texture | null },
  uReflectionMatrix: { value: new Matrix4() },
  uMirror: { value: 0 },
  uReveal: { value: 0 },
  uScan: { value: 0 },
  uScanA: { value: 0 },
  uPower: { value: 1e5 },
  uHeroDark: { value: -10 },
  uMoon: { value: 0 },
  uTarget: { value: TARGET },
  uTargetN: { value: NORMAL },
  uTargetX: { value: RIGHT },
  uTargetSize: { value: new Vector3(WINDOW.width, WINDOW.height, 0) },
};

export const updateUniforms = (t: number) => {
  U.uTime.value = t;
  U.uReveal.value = revealRadius(t);
  U.uScan.value = scanRadius(t);
  U.uScanA.value = scanStrength(t);
  U.uPower.value = powerRadius(t);
  U.uHeroDark.value = heroDarkHeight(t);
  U.uMoon.value = moonlight(t);
};
