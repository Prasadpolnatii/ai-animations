import React, { useMemo } from "react";
import * as THREE from "three";

// Driving rain: thousands of thin streaks (motion-blurred drops) in a volume around the camera,
// slanted by the wind, positioned entirely from the frame time in the vertex shader. The sea hides
// drops below its surface (depth test).

const COUNT = 14000;
const BOX = { x: 46, y: 34, z: 90 }; // around the camera: x ±23, y -4..30, z -85..+5

const vertex = /* glsl */ `
attribute vec3 aOffset;
attribute float aSpeed;
attribute float aLen;
attribute float aWidth;
uniform float uTime;
uniform vec3 uCam;
uniform float uWind;
varying float vAlpha;
varying float vAlong;
void main() {
  float y = mod(aOffset.y - aSpeed * uTime, ${BOX.y.toFixed(1)}) - 4.0;
  float fall = (${BOX.y.toFixed(1)} - 4.0) - y;
  vec3 base = vec3(uCam.x + aOffset.x + uWind * fall * 0.25, y, uCam.z + aOffset.z);
  vec3 vel = normalize(vec3(uWind, -1.0, 0.0));
  vec3 toCam = normalize(uCam - base);
  vec3 side = normalize(cross(vel, toCam));
  vec3 p = base + side * position.x * aWidth + vel * position.y * aLen;
  vAlong = position.y + 0.5;
  float d = length(uCam - base);
  vAlpha = smoothstep(95.0, 25.0, d) * smoothstep(2.5, 6.0, d);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`;

const fragment = /* glsl */ `
uniform float uFlash;
varying float vAlpha;
varying float vAlong;
void main() {
  float a = vAlpha * sin(vAlong * 3.14159) * (0.2 + uFlash * 0.55);
  gl_FragColor = vec4(vec3(0.72, 0.78, 0.86) + uFlash * 0.4, a);
}
`;

const rng = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

export const Rain: React.FC<{ time: number; flash: number; camera: THREE.Vector3; wind: number }> = ({ time, flash, camera, wind }) => {
  const { geometry, material } = useMemo(() => {
    const quad = new THREE.PlaneGeometry(1, 1);
    const g = new THREE.InstancedBufferGeometry();
    g.index = quad.index;
    g.setAttribute("position", quad.getAttribute("position"));
    const r = rng(42);
    const off = new Float32Array(COUNT * 3);
    const speed = new Float32Array(COUNT);
    const len = new Float32Array(COUNT);
    const width = new Float32Array(COUNT);
    for (let i = 0; i < COUNT; i++) {
      off[i * 3] = (r() - 0.5) * BOX.x;
      off[i * 3 + 1] = r() * BOX.y;
      off[i * 3 + 2] = -r() * BOX.z + 5;
      speed[i] = 11 + r() * 5; // m/s
      len[i] = 0.5 + r() * 0.5; // a drop's streak during one 1/30 s exposure
      width[i] = 0.012 + r() * 0.01;
    }
    g.setAttribute("aOffset", new THREE.InstancedBufferAttribute(off, 3));
    g.setAttribute("aSpeed", new THREE.InstancedBufferAttribute(speed, 1));
    g.setAttribute("aLen", new THREE.InstancedBufferAttribute(len, 1));
    g.setAttribute("aWidth", new THREE.InstancedBufferAttribute(width, 1));
    g.instanceCount = COUNT;
    const m = new THREE.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uFlash: { value: 0 }, uCam: { value: new THREE.Vector3() }, uWind: { value: 0 } },
    });
    return { geometry: g, material: m };
  }, []);
  material.uniforms.uTime.value = time;
  material.uniforms.uFlash.value = flash;
  material.uniforms.uCam.value.copy(camera);
  material.uniforms.uWind.value = wind;
  return <mesh geometry={geometry} material={material} frustumCulled={false} renderOrder={5} />;
};
