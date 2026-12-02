import React, { useMemo } from "react";
import * as THREE from "three";
import { GERSTNER_GLSL, NOISE_GLSL, SKY_NIGHT_GLSL, SKY_SUNRISE_GLSL } from "./waves";

// The open ocean (from Jonah's storm sea, jonah/src/storm/Ocean.tsx): Gerstner waves displaced in the
// vertex shader; per pixel, the exact wave normal plus fine wind ripples, fresnel reflection of the
// sky, light through thin crests, foam on breaking crests and along the hull, the sun's (or moon's)
// glitter path, lantern glints and distance haze. A mood sets the colours: sunrise or night.

export type Mood = "sunrise" | "night";
type Look = { sky: string; deep: string; scatter: string; foam: string; haze: string; hazeK: number; glitter: string; glitterPow: number; foamK: number };
const LOOK: Record<Mood, Look> = {
  sunrise: {
    sky: SKY_SUNRISE_GLSL,
    deep: "vec3(0.012, 0.035, 0.065)",
    scatter: "vec3(0.04, 0.13, 0.16)",
    foam: "vec3(0.86, 0.8, 0.74)",
    haze: "vec3(0.98, 0.66, 0.42)",
    hazeK: 0.0011,
    glitter: "vec3(1.0, 0.74, 0.42)",
    glitterPow: 240,
    foamK: 0.75,
  },
  night: {
    sky: SKY_NIGHT_GLSL,
    deep: "vec3(0.002, 0.005, 0.009)",
    scatter: "vec3(0.006, 0.016, 0.022)",
    foam: "vec3(0.1, 0.11, 0.13)",
    haze: "vec3(0.035, 0.045, 0.065)",
    hazeK: 0.006,
    glitter: "vec3(0.55, 0.6, 0.72)",
    glitterPow: 180,
    foamK: 0.5,
  },
};

const vertex = /* glsl */ `
uniform float uTime;
uniform float uSea;
varying vec3 vWorld;
varying vec2 vGrid;
varying float vFade;
${GERSTNER_GLSL}
void main() {
  vec3 p = (modelMatrix * vec4(position, 1.0)).xyz;
  vec2 g = p.xz;
  float dist = length(g - cameraPosition.xz);
  float fade = (1.0 - smoothstep(180.0, 520.0, dist)) * uSea; // calm the far sea (no shimmer at the horizon)
  p += gerstner(g, uTime, fade);
  vWorld = p;
  vGrid = g;
  vFade = fade;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`;

const fragmentFor = (k: Look) => /* glsl */ `
varying vec3 vWorld;
varying vec2 vGrid;
varying float vFade;
uniform vec4 uShip; // x, z, cos(heading), sin(heading)
uniform vec2 uHull; // half-length, half-beam
uniform vec3 uLampPos[2];
uniform float uLampI[2];
${NOISE_GLSL}
${k.sky}
${GERSTNER_GLSL}
float ripples(vec2 p) {
  return fbm3(p * 0.45 + vec2(uTime * 0.5, uTime * 0.2)) + 0.5 * fbm3(p * 1.7 - vec2(uTime * 0.9, 0.0));
}
void main() {
  vec3 n;
  float jac;
  gerstnerNormal(vGrid, uTime, vFade, n, jac);
  float dist = length(cameraPosition - vWorld);
  float e = 0.12;
  vec2 q = vWorld.xz;
  float r0 = ripples(q);
  float rx = ripples(q + vec2(e, 0.0));
  float rz = ripples(q + vec2(0.0, e));
  float detail = 0.35 * (1.0 - smoothstep(20.0, 200.0, dist));
  n = normalize(n + vec3(-(rx - r0) / e, 0.0, -(rz - r0) / e) * detail);

  vec3 v = normalize(cameraPosition - vWorld);
  float ndv = max(dot(n, v), 0.0);
  float fres = 0.02 + 0.98 * pow(1.0 - ndv, 5.0);
  vec3 r = reflect(-v, n);
  r.y = abs(r.y) + 0.01;
  vec3 refl = skyColor(normalize(r));

  vec3 deep = ${k.deep};
  vec3 scatter = ${k.scatter};
  float crest = clamp(vWorld.y * 0.4 + 0.4, 0.0, 1.0);
  float back = pow(max(dot(v, -uSunDir), 0.0), 3.0);
  vec3 body = deep + scatter * crest * (0.35 + 0.9 * back);
  vec3 col = mix(body, refl, clamp(fres, 0.0, 1.0));

  // the glitter path of the sun (or moon)
  col += ${k.glitter} * pow(max(dot(r, uSunDir), 0.0), ${k.glitterPow.toFixed(1)}) * 2.4;

  // foam: lace on breaking crests, faint streaks along the wind (+x)
  vec2 wq = vec2(vWorld.x * 0.16 - uTime * 0.4, vWorld.z * 0.75);
  float lace = fbm(vWorld.xz * 1.1 + vec2(uTime * 0.5, uTime * 0.2));
  float cells = fbm(vWorld.xz * 2.6 - vec2(uTime * 0.7, 0.0));
  float pinch = pow(smoothstep(0.5, 0.05, jac), 1.5);
  float whitecap = pinch * smoothstep(0.3, 0.9, lace * 0.75 + cells * 0.45);
  float streak = fbm(wq) * fbm(wq * 2.3 + 3.0);
  float streaks = 0.12 * smoothstep(0.28, 0.42, streak) * smoothstep(0.35, 0.7, cells) * vFade;
  float foam = max(whitecap, streaks) * (0.45 + 0.55 * cells) * smoothstep(3.0, 14.0, dist);
  // where the hull cuts the water: a churned band along the waterline, heaviest at the bow, and a wake
  vec2 dsh = vWorld.xz - uShip.xy;
  float along = uShip.z * dsh.x - uShip.w * dsh.y;
  float across = uShip.w * dsh.x + uShip.z * dsh.y;
  float hu = clamp(along / (2.0 * uHull.x) + 0.5, 0.0, 1.0);
  float hw = uHull.y * pow(sin(3.14159 * hu), 0.55) * 0.92;
  float edge = abs(across) - hw;
  float inHull = step(-uHull.x, along) * step(along, uHull.x);
  float band = inHull * smoothstep(2.0 + 2.6 * hu, 0.0, edge) * step(-0.6, edge) * (0.5 + 0.9 * smoothstep(0.5, 0.95, hu));
  float behind = max(0.0, -along - uHull.x);
  float wake = smoothstep(1.2 + 0.22 * behind, 0.0, abs(across)) * exp(-behind / 18.0) * step(along, -uHull.x + 0.5);
  float churn = smoothstep(0.22, 0.62, fbm(vWorld.xz * 1.6 + vec2(uTime * 1.2, uTime * 0.5)) * 0.8 + cells * 0.4);
  foam = max(foam, min(1.0, max(band, wake * 0.8) * churn * 1.25));
  col = mix(col, ${k.foam} * (0.7 + 0.3 * n.y), clamp(foam, 0.0, 1.0) * ${k.foamK.toFixed(2)});

  // lantern glints and glow on the water
  for (int i = 0; i < 2; i++) {
    vec3 lv = uLampPos[i] - vWorld;
    float ld = length(lv);
    vec3 lh = normalize(v + lv / ld);
    float lamp = uLampI[i] / (1.0 + ld * ld * 0.05);
    col += vec3(1.0, 0.62, 0.28) * lamp * (pow(max(dot(n, lh), 0.0), 60.0) * 1.2 + 0.015);
  }

  // haze towards the horizon
  col = mix(col, ${k.haze}, 1.0 - exp(-dist * ${k.hazeK.toFixed(4)}));
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export type OceanShip = { x: number; z: number; heading: number; lamps: { pos: THREE.Vector3; intensity: number }[] };

export const Ocean: React.FC<{ mood: Mood; time: number; sea: number; sunDir: THREE.Vector3; center: [number, number]; ship: OceanShip }> = ({
  mood,
  time,
  sea,
  sunDir,
  center,
  ship,
}) => {
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(1100, 1100, 720, 720);
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragmentFor(LOOK[mood]),
        uniforms: {
          uTime: { value: 0 },
          uSea: { value: 1 },
          uFlash: { value: 0 },
          uFlashDir: { value: new THREE.Vector3(0, 1, 0) },
          uSunDir: { value: new THREE.Vector3(0, 0.2, -1).normalize() },
          uShip: { value: new THREE.Vector4(0, 0, 1, 0) },
          uHull: { value: new THREE.Vector2(11, 3.1) },
          uLampPos: { value: [new THREE.Vector3(), new THREE.Vector3()] },
          uLampI: { value: [0, 0] },
        },
      }),
    [mood],
  );
  material.uniforms.uTime.value = time;
  material.uniforms.uSea.value = sea;
  material.uniforms.uSunDir.value.copy(sunDir);
  material.uniforms.uShip.value.set(ship.x, ship.z, Math.cos(ship.heading), Math.sin(ship.heading));
  [0, 1].forEach((i) => {
    const l = ship.lamps[i];
    material.uniforms.uLampPos.value[i].copy(l ? l.pos : new THREE.Vector3(0, -100, 0));
    material.uniforms.uLampI.value[i] = l ? l.intensity : 0;
  });
  return <mesh geometry={geometry} material={material} position={[center[0], 0, center[1]]} frustumCulled={false} />;
};

const skyVertex = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize((modelMatrix * vec4(position, 1.0)).xyz - cameraPosition);
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
}
`;
const skyFragmentFor = (k: Look) => /* glsl */ `
varying vec3 vDir;
${NOISE_GLSL}
${k.sky}
void main() {
  gl_FragColor = vec4(skyColor(normalize(vDir)), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export const Sky: React.FC<{ mood: Mood; time: number; sunDir: THREE.Vector3; center: [number, number, number] }> = ({ mood, time, sunDir, center }) => {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: skyVertex,
        fragmentShader: skyFragmentFor(LOOK[mood]),
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: { uTime: { value: 0 }, uFlash: { value: 0 }, uFlashDir: { value: new THREE.Vector3(0, 1, 0) }, uSunDir: { value: new THREE.Vector3(0, 0.2, -1) } },
      }),
    [mood],
  );
  material.uniforms.uTime.value = time;
  material.uniforms.uSunDir.value.copy(sunDir);
  return (
    <mesh material={material} position={center} renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[1500, 48, 24]} />
    </mesh>
  );
};
