import React, { useMemo } from "react";
import * as THREE from "three";
import { GERSTNER_GLSL, NOISE_GLSL } from "../storm/waves";

// The world under the storm: the water's own colour by direction (light above, black below), the
// wave surface seen from beneath (a bright rippling window of sky inside ~48 degrees, the rest a
// dark mirror), shafts of light slanting down, and drifting particles. Time-driven only.

export const FOG_COLOR = new THREE.Color("#0a3a45");
export const FOG_DENSITY = 0.026;

const rng = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

// ---------- Backdrop: the colour of the water in every direction ----------
const backVertex = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize((modelMatrix * vec4(position, 1.0)).xyz - cameraPosition);
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
}
`;
const backFragment = /* glsl */ `
varying vec3 vDir;
uniform vec3 uFog;
void main() {
  float h = vDir.y;
  vec3 up = vec3(0.09, 0.3, 0.33);
  vec3 down = vec3(0.0015, 0.008, 0.011);
  vec3 col = mix(uFog, up, smoothstep(0.0, 0.9, h));
  col = mix(col, down, smoothstep(-0.05, -0.9, h));
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export const Backdrop: React.FC<{ center: THREE.Vector3 }> = ({ center }) => {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: backVertex,
        fragmentShader: backFragment,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { uFog: { value: FOG_COLOR.clone() } },
      }),
    [],
  );
  return (
    <mesh material={material} position={center} renderOrder={-2} frustumCulled={false}>
      <sphereGeometry args={[800, 32, 16]} />
    </mesh>
  );
};

// ---------- The surface, from below ----------
const surfVertex = /* glsl */ `
uniform float uTime;
varying vec3 vWorld;
varying vec2 vGrid;
${GERSTNER_GLSL}
void main() {
  vec3 p = (modelMatrix * vec4(position, 1.0)).xyz;
  vGrid = p.xz;
  p += gerstner(p.xz, uTime, 0.7);
  vWorld = p;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`;
const surfFragment = /* glsl */ `
uniform float uTime;
uniform vec3 uFog;
uniform float uDensity;
varying vec3 vWorld;
varying vec2 vGrid;
${NOISE_GLSL}
${GERSTNER_GLSL}
void main() {
  vec3 n;
  float jac;
  gerstnerNormal(vGrid, uTime, 0.7, n, jac);
  float r = fbm(vWorld.xz * 0.6 + uTime * vec2(0.5, 0.2));
  n = normalize(n + vec3(r - 0.5, 0.0, fbm(vWorld.xz * 0.6 - uTime * 0.4) - 0.5) * 0.5);
  vec3 ray = normalize(vWorld - cameraPosition);  // looking up through the water
  float cosI = dot(ray, n);                         // angle against the surface normal
  float window = smoothstep(0.5, 0.9, cosI);        // Snell's window (critical angle ~48.6 deg)
  float ripple = fbm(vWorld.xz * 1.8 - uTime * vec2(0.9, 0.3));
  vec3 sky = vec3(0.32, 0.45, 0.5) * (0.6 + 0.5 * r + 0.5 * smoothstep(0.45, 0.8, ripple));
  vec3 mirror = vec3(0.02, 0.085, 0.1) * (0.8 + 0.4 * r);
  vec3 col = mix(mirror, sky, window);
  col += vec3(0.6, 0.75, 0.8) * smoothstep(0.35, 0.05, jac) * 0.5 * window; // churned water at the crests
  float d = length(vWorld - cameraPosition);
  col = mix(uFog, col, exp(-pow(d * uDensity * 0.8, 2.0)));
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export const SurfaceFromBelow: React.FC<{ time: number; center: [number, number] }> = ({ time, center }) => {
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(500, 500, 300, 300);
    g.rotateX(Math.PI / 2); // facing down
    return g;
  }, []);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: surfVertex,
        fragmentShader: surfFragment,
        side: THREE.DoubleSide,
        uniforms: {
          uTime: { value: 0 },
          uFog: { value: FOG_COLOR.clone() },
          uDensity: { value: FOG_DENSITY },
        },
      }),
    [],
  );
  material.uniforms.uTime.value = time;
  return <mesh geometry={geometry} material={material} position={[center[0], 0, center[1]]} frustumCulled={false} />;
};

// ---------- Shafts of light ----------
const rayVertex = /* glsl */ `
attribute vec4 aRay; // x, z, width, seed
uniform float uTime;
uniform vec3 uCam;
varying vec2 vUv;
varying float vSeed;
varying float vDist;
void main() {
  vec3 base = vec3(aRay.x, 0.0, aRay.y);
  vec3 toCam = uCam - base;
  vec3 side = normalize(vec3(toCam.z, 0.0, -toCam.x));
  float depth = (0.5 - position.y) * 70.0;            // 0 at the surface, 70 m down
  vec3 slant = vec3(0.18, -1.0, 0.08);                 // the light comes in at an angle
  vec3 p = base + slant * depth + side * position.x * aRay.z * (1.0 + depth * 0.012);
  vUv = vec2(position.x + 0.5, depth / 70.0);
  vSeed = aRay.w;
  vDist = length(uCam - p);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`;
const rayFragment = /* glsl */ `
uniform float uTime;
uniform float uStrength;
varying vec2 vUv;
varying float vSeed;
varying float vDist;
${NOISE_GLSL}
void main() {
  float across = sin(vUv.x * 3.14159);
  float shimmer = 0.55 + 0.45 * vnoise(vec2(vSeed * 13.0 + uTime * 0.9, vUv.y * 3.0));
  float fade = (1.0 - smoothstep(0.0, 1.0, vUv.y)) * smoothstep(0.0, 0.04, vUv.y);
  float a = across * across * shimmer * fade * uStrength * exp(-vDist * 0.012);
  gl_FragColor = vec4(vec3(0.55, 0.82, 0.86) * a, 1.0);
}
`;

export const LightShafts: React.FC<{ time: number; camera: THREE.Vector3; strength: number }> = ({ time, camera, strength }) => {
  const { geometry, material } = useMemo(() => {
    const quad = new THREE.PlaneGeometry(1, 1);
    const g = new THREE.InstancedBufferGeometry();
    g.index = quad.index;
    g.setAttribute("position", quad.getAttribute("position"));
    const r = rng(5);
    const N = 26;
    const rays = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) rays.set([(r() - 0.5) * 70, -r() * 70 + 5, 1.5 + r() * 5, r()], i * 4);
    g.setAttribute("aRay", new THREE.InstancedBufferAttribute(rays, 4));
    g.instanceCount = N;
    const m = new THREE.ShaderMaterial({
      vertexShader: rayVertex,
      fragmentShader: rayFragment,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: { uTime: { value: 0 }, uCam: { value: new THREE.Vector3() }, uStrength: { value: 0.2 } },
    });
    return { geometry: g, material: m };
  }, []);
  material.uniforms.uTime.value = time;
  material.uniforms.uCam.value.copy(camera);
  material.uniforms.uStrength.value = 0.2 * strength;
  return <mesh geometry={geometry} material={material} frustumCulled={false} renderOrder={3} />;
};

// ---------- Drifting particles (and bubbles) ----------
const dotVertex = /* glsl */ `
attribute vec4 aDot; // x, y, z, seed
attribute float aSize;
uniform float uTime;
uniform vec3 uCam;
uniform float uRise; // bubbles rise; particles drift
uniform float uBirth;
varying vec2 vUv;
varying float vAlpha;
void main() {
  vec3 p;
  float alive = 1.0;
  if (uRise > 0.5) {
    // bubble: born at uBirth + its delay, rising faster as it grows, wobbling
    float age = uTime - uBirth - aDot.w * 1.2;
    alive = step(0.0, age);
    age = max(age, 0.0);
    p = aDot.xyz + vec3(0.25 * sin(age * 7.0 + aDot.w * 40.0), (1.2 + aDot.w * 1.8) * age + 0.4 * age * age, 0.25 * cos(age * 6.0 + aDot.w * 30.0));
    alive *= step(p.y, -0.2);
  } else {
    p = aDot.xyz + vec3(0.3 * sin(uTime * 0.3 + aDot.w * 20.0), -0.15 * uTime + 0.2 * sin(uTime * 0.5 + aDot.w * 9.0), 0.3 * cos(uTime * 0.25 + aDot.w * 15.0));
  }
  vec4 mv = viewMatrix * vec4(p, 1.0);
  mv.xy += position.xy * aSize;
  vUv = position.xy + 0.5;
  float d = length(uCam - p);
  vAlpha = alive * exp(-pow(d * ${FOG_DENSITY.toFixed(3)}, 2.0)) * smoothstep(0.3, 1.2, d);
  gl_Position = projectionMatrix * mv;
}
`;
const dotFragment = /* glsl */ `
uniform float uRise;
varying vec2 vUv;
varying float vAlpha;
void main() {
  float d = length(vUv - 0.5) * 2.0;
  float a;
  vec3 c;
  if (uRise > 0.5) {
    a = (smoothstep(1.0, 0.8, d) * (0.25 + 0.75 * smoothstep(0.55, 0.9, d))); // a bright rim, a clear middle
    a += smoothstep(0.35, 0.0, length(vUv - vec2(0.35, 0.65)) * 2.0) * 0.6; // the highlight
    c = vec3(0.85, 0.95, 1.0);
  } else {
    a = smoothstep(1.0, 0.0, d) * 0.5;
    c = vec3(0.6, 0.75, 0.75);
  }
  gl_FragColor = vec4(c, a * vAlpha);
}
`;

const dotsMaterial = (rise: boolean) =>
  new THREE.ShaderMaterial({
    vertexShader: dotVertex,
    fragmentShader: dotFragment,
    transparent: true,
    depthWrite: false,
    uniforms: { uTime: { value: 0 }, uCam: { value: new THREE.Vector3() }, uRise: { value: rise ? 1 : 0 }, uBirth: { value: 0 } },
  });

export const Particles: React.FC<{ time: number; camera: THREE.Vector3 }> = ({ time, camera }) => {
  const { geometry, material } = useMemo(() => {
    const quad = new THREE.PlaneGeometry(1, 1);
    const g = new THREE.InstancedBufferGeometry();
    g.index = quad.index;
    g.setAttribute("position", quad.getAttribute("position"));
    const r = rng(9);
    const N = 5000;
    const dots = new Float32Array(N * 4);
    const size = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      dots.set([(r() - 0.5) * 50, -1 - r() * 45, -r() * 60 + 12, r()], i * 4);
      size[i] = 0.025 + r() * 0.05;
    }
    g.setAttribute("aDot", new THREE.InstancedBufferAttribute(dots, 4));
    g.setAttribute("aSize", new THREE.InstancedBufferAttribute(size, 1));
    g.instanceCount = N;
    return { geometry: g, material: dotsMaterial(false) };
  }, []);
  material.uniforms.uTime.value = time;
  material.uniforms.uCam.value.copy(camera);
  return <mesh geometry={geometry} material={material} frustumCulled={false} renderOrder={6} />;
};

// A burst of bubbles from a point (where Jonah hit the water), released over ~1 s, plus a trail
export const Bubbles: React.FC<{ time: number; camera: THREE.Vector3; at: [number, number, number]; birth: number; count: number; spread: number; seed: number }> = ({
  time,
  camera,
  at,
  birth,
  count,
  spread,
  seed,
}) => {
  const { geometry, material } = useMemo(() => {
    const quad = new THREE.PlaneGeometry(1, 1);
    const g = new THREE.InstancedBufferGeometry();
    g.index = quad.index;
    g.setAttribute("position", quad.getAttribute("position"));
    const r = rng(seed);
    const dots = new Float32Array(count * 4);
    const size = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      dots.set([at[0] + (r() - 0.5) * spread, at[1] + (r() - 0.5) * spread * 0.6, at[2] + (r() - 0.5) * spread, Math.pow(r(), 1.5)], i * 4);
      size[i] = 0.03 + Math.pow(r(), 3) * 0.22;
    }
    g.setAttribute("aDot", new THREE.InstancedBufferAttribute(dots, 4));
    g.setAttribute("aSize", new THREE.InstancedBufferAttribute(size, 1));
    g.instanceCount = count;
    return { geometry: g, material: dotsMaterial(true) };
  }, [at, count, spread, seed]);
  material.uniforms.uTime.value = time;
  material.uniforms.uBirth.value = birth;
  material.uniforms.uCam.value.copy(camera);
  return <mesh geometry={geometry} material={material} frustumCulled={false} renderOrder={7} />;
};
