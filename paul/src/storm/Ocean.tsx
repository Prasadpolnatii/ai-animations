import React, { useMemo } from "react";
import * as THREE from "three";
import { GERSTNER_GLSL, NOISE_GLSL, SKY_GLSL } from "./waves";

// The storm sea: Gerstner waves displaced in the vertex shader; per pixel, the exact wave normal plus
// fine rain-roughened ripples, fresnel reflection of the storm sky, green light through thin crests,
// foam where the surface pinches and on the highest crests, lightning glints, and distance haze.

const vertex = /* glsl */ `
uniform float uTime;
varying vec3 vWorld;
varying vec2 vGrid;
varying float vFade;
${GERSTNER_GLSL}
void main() {
  vec3 p = (modelMatrix * vec4(position, 1.0)).xyz;
  vec2 g = p.xz;
  float dist = length(g - cameraPosition.xz);
  float fade = 1.0 - smoothstep(180.0, 520.0, dist); // calm the far sea (no shimmer at the horizon)
  p += gerstner(g, uTime, fade);
  vWorld = p;
  vGrid = g;
  vFade = fade;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`;

const fragment = /* glsl */ `
varying vec3 vWorld;
varying vec2 vGrid;
varying float vFade;
uniform vec3 uSunDir;
uniform vec4 uShip; // x, z, cos(heading), sin(heading)
uniform vec2 uHull; // half-length, half-beam
uniform vec3 uLampPos[2];
uniform float uLampI[2];
${NOISE_GLSL}
${SKY_GLSL}
${GERSTNER_GLSL}
float ripples(vec2 p) {
  return fbm3(p * 0.45 + vec2(uTime * 0.9, uTime * 0.35)) + 0.5 * fbm3(p * 1.7 - vec2(uTime * 1.6, 0.0));
}
void main() {
  vec3 n;
  float jac;
  gerstnerNormal(vGrid, uTime, vFade, n, jac);
  float dist = length(cameraPosition - vWorld);
  // fine ripples (wind + rain), fading with distance
  float e = 0.12;
  vec2 q = vWorld.xz;
  float r0 = ripples(q);
  float rx = ripples(q + vec2(e, 0.0));
  float rz = ripples(q + vec2(0.0, e));
  float detail = 0.55 * (1.0 - smoothstep(20.0, 160.0, dist));
  n = normalize(n + vec3(-(rx - r0) / e, 0.0, -(rz - r0) / e) * detail);

  vec3 v = normalize(cameraPosition - vWorld);
  float ndv = max(dot(n, v), 0.0);
  float fres = 0.02 + 0.98 * pow(1.0 - ndv, 5.0);
  vec3 r = reflect(-v, n);
  r.y = abs(r.y) + 0.01;
  vec3 refl = skyColor(normalize(r));

  vec3 deep = vec3(0.007, 0.018, 0.024);
  vec3 scatter = vec3(0.03, 0.095, 0.09);
  float crest = clamp(vWorld.y * 0.32 + 0.35, 0.0, 1.0);
  float back = pow(max(dot(v, -uSunDir), 0.0), 3.0);
  vec3 body = deep + scatter * crest * (0.35 + 0.9 * back) * (1.0 + uFlash * 1.2);
  vec3 col = mix(body, refl, clamp(fres, 0.0, 1.0));

  // foam: where the surface pinches (breaking crests) and on the highest crests, broken up by noise
  // foam: lace on the breaking crests (where the surface pinches), wind-stretched streaks on the
  // faces; the wind blows along +x
  vec2 wq = vec2(vWorld.x * 0.16 - uTime * 0.5, vWorld.z * 0.75);
  float lace = fbm(vWorld.xz * 1.1 + vec2(uTime * 0.6, uTime * 0.2));
  float cells = fbm(vWorld.xz * 2.6 - vec2(uTime * 0.8, 0.0));
  float pinch = pow(smoothstep(0.5, 0.05, jac), 1.5);
  float whitecap = pinch * smoothstep(0.3, 0.9, lace * 0.75 + cells * 0.45);
  float streak = fbm(wq) * fbm(wq * 2.3 + 3.0);
  float streaks = 0.22 * smoothstep(0.26, 0.42, streak) * smoothstep(0.35, 0.7, cells) * vFade;
  float foam = max(whitecap, streaks) * (0.45 + 0.55 * cells) * smoothstep(3.0, 14.0, dist);
  // where the hull cuts the water: a churned band along the waterline, heaviest at the bow, and a
  // short wake trailing from the stern
  vec2 dsh = vWorld.xz - uShip.xy;
  float along = uShip.z * dsh.x - uShip.w * dsh.y;
  float across = uShip.w * dsh.x + uShip.z * dsh.y;
  float hu = clamp(along / (2.0 * uHull.x) + 0.5, 0.0, 1.0);
  float hw = uHull.y * pow(sin(3.14159 * hu), 0.55) * 0.92;
  float edge = abs(across) - hw;
  float inHull = step(-uHull.x, along) * step(along, uHull.x);
  float band = inHull * smoothstep(2.2 + 2.8 * hu, 0.0, edge) * step(-0.6, edge) * (0.6 + 0.9 * smoothstep(0.5, 0.95, hu));
  float behind = max(0.0, -along - uHull.x);
  float wake = smoothstep(1.2 + 0.22 * behind, 0.0, abs(across)) * exp(-behind / 14.0) * step(along, -uHull.x + 0.5);
  float churn = smoothstep(0.22, 0.62, fbm(vWorld.xz * 1.6 + vec2(uTime * 1.4, uTime * 0.6)) * 0.8 + cells * 0.4);
  foam = max(foam, min(1.0, max(band, wake * 0.8) * churn * 1.25));
  vec3 foamCol = vec3(0.4, 0.45, 0.48) * (0.7 + 0.3 * n.y) + vec3(0.25, 0.3, 0.4) * uFlash;
  col = mix(col, foamCol, clamp(foam, 0.0, 1.0) * 0.8);

  // the lanterns' warm glints and glow on the water
  for (int i = 0; i < 2; i++) {
    vec3 lv = uLampPos[i] - vWorld;
    float ld = length(lv);
    vec3 lh = normalize(v + lv / ld);
    float lamp = uLampI[i] / (1.0 + ld * ld * 0.08);
    col += vec3(1.0, 0.62, 0.28) * lamp * (pow(max(dot(n, lh), 0.0), 60.0) * 0.9 + 0.012);
  }

  // lightning glints on the wave faces
  vec3 hv = normalize(v + uFlashDir);
  col += vec3(0.75, 0.82, 1.0) * uFlash * pow(max(dot(n, hv), 0.0), 120.0) * 2.5;

  // rain haze towards the horizon
  vec3 haze = vec3(0.2, 0.235, 0.27) + vec3(0.25, 0.28, 0.35) * uFlash * 0.3;
  col = mix(col, haze, 1.0 - exp(-dist * 0.0052));

  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export type OceanShip = { x: number; z: number; heading: number; lamps: { pos: THREE.Vector3; intensity: number }[] };

export const Ocean: React.FC<{ time: number; flash: number; flashDir: THREE.Vector3; center: [number, number]; ship: OceanShip }> = ({
  time,
  flash,
  flashDir,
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
        fragmentShader: fragment,
        uniforms: {
          uTime: { value: 0 },
          uFlash: { value: 0 },
          uFlashDir: { value: new THREE.Vector3(0, 1, 0) },
          uSunDir: { value: new THREE.Vector3(-0.3, 0.35, -1).normalize() },
          uShip: { value: new THREE.Vector4(0, 0, 1, 0) },
          uHull: { value: new THREE.Vector2(17, 5.0) },
          uLampPos: { value: [new THREE.Vector3(), new THREE.Vector3()] },
          uLampI: { value: [0, 0] },
        },
      }),
    [],
  );
  material.uniforms.uTime.value = time;
  material.uniforms.uFlash.value = flash;
  material.uniforms.uFlashDir.value.copy(flashDir);
  material.uniforms.uShip.value.set(ship.x, ship.z, Math.cos(ship.heading), Math.sin(ship.heading));
  ship.lamps.forEach((l, i) => {
    material.uniforms.uLampPos.value[i].copy(l.pos);
    material.uniforms.uLampI.value[i] = l.intensity;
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
const skyFragment = /* glsl */ `
varying vec3 vDir;
${NOISE_GLSL}
${SKY_GLSL}
void main() {
  gl_FragColor = vec4(skyColor(normalize(vDir)), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export const Sky: React.FC<{ time: number; flash: number; flashDir: THREE.Vector3; center: [number, number, number] }> = ({
  time,
  flash,
  flashDir,
  center,
}) => {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: skyVertex,
        fragmentShader: skyFragment,
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: { uTime: { value: 0 }, uFlash: { value: 0 }, uFlashDir: { value: new THREE.Vector3(0, 1, 0) } },
      }),
    [],
  );
  material.uniforms.uTime.value = time;
  material.uniforms.uFlash.value = flash;
  material.uniforms.uFlashDir.value.copy(flashDir);
  return (
    <mesh material={material} position={center} renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[1500, 48, 24]} />
    </mesh>
  );
};
