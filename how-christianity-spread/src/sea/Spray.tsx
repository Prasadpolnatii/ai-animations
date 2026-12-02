import React, { useMemo } from "react";
import * as THREE from "three";
import { L } from "./Caravel";

// Bow spray: droplets thrown up and out where the bow cuts into the sea, each on a ballistic arc,
// more of them when the water rises against the bow. Drawn as soft camera-facing discs, in the
// ship's own frame (so they leave from the bow as it pitches). Fully determined by time.

const COUNT = 1400;
const LIFE = 1.15; // s

const vertex = /* glsl */ `
attribute vec4 aSeed; // emission along the bow, side, speed, phase
attribute float aSize;
uniform float uTime;
uniform float uL;
uniform float uPower;
varying float vAlpha;
varying vec2 vUv;
void main() {
  float age = mod(uTime + aSeed.w * ${LIFE.toFixed(2)}, ${LIFE.toFixed(2)});
  float side = aSeed.y < 0.5 ? -1.0 : 1.0;
  float along = uL * 0.5 - 0.6 - aSeed.x * 5.5;           // the forward part of the hull
  float u = along / uL + 0.5;
  float hw = 3.1 * pow(sin(3.14159 * u), 0.55) * 0.92;   // the hull's half-width there
  vec3 start = vec3(along, 0.15, side * (hw + 0.15));
  vec3 vel = vec3(1.2 + aSeed.z * 1.5, 3.0 + aSeed.z * 4.0 * (1.0 - aSeed.x * 0.6), side * (2.0 + aSeed.z * 3.5));
  vec3 p = start + vel * age + vec3(0.0, -4.9 * age * age, 0.0);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  float grow = 0.5 + age * 1.6;
  mv.xy += position.xy * aSize * grow;
  vUv = position.xy + 0.5;
  float life = age / ${LIFE.toFixed(2)};
  vAlpha = uPower * smoothstep(0.0, 0.08, life) * (1.0 - life) * step(-0.3, p.y);
  gl_Position = projectionMatrix * mv;
}
`;
const fragment = /* glsl */ `
uniform float uFlash;
varying float vAlpha;
varying vec2 vUv;
void main() {
  float d = length(vUv - 0.5);
  float a = smoothstep(0.5, 0.0, d) * vAlpha;
  gl_FragColor = vec4(vec3(0.7, 0.74, 0.77) + uFlash * 0.5, a * 0.8);
}
`;

const rng = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

export const Spray: React.FC<{ time: number; flash: number; plunge: number }> = ({ time, flash, plunge }) => {
  const { geometry, material } = useMemo(() => {
    const quad = new THREE.PlaneGeometry(1, 1);
    const g = new THREE.InstancedBufferGeometry();
    g.index = quad.index;
    g.setAttribute("position", quad.getAttribute("position"));
    const r = rng(77);
    const seed = new Float32Array(COUNT * 4);
    const size = new Float32Array(COUNT);
    for (let i = 0; i < COUNT; i++) {
      seed.set([Math.pow(r(), 1.6), r(), r(), r()], i * 4);
      size[i] = 0.16 + r() * 0.34;
    }
    g.setAttribute("aSeed", new THREE.InstancedBufferAttribute(seed, 4));
    g.setAttribute("aSize", new THREE.InstancedBufferAttribute(size, 1));
    g.instanceCount = COUNT;
    const m = new THREE.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      transparent: true,
      depthWrite: false,
      uniforms: { uTime: { value: 0 }, uL: { value: L }, uPower: { value: 0 }, uFlash: { value: 0 } },
    });
    return { geometry: g, material: m };
  }, []);
  material.uniforms.uTime.value = time;
  material.uniforms.uPower.value = Math.min(1, 0.45 + plunge * 0.5);
  material.uniforms.uFlash.value = flash;
  return <mesh geometry={geometry} material={material} frustumCulled={false} renderOrder={4} />;
};
