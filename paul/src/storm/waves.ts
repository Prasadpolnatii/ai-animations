// One storm sea, shared by the ocean shader (GLSL) and the ship's buoyancy (JS), so the ship rides
// exactly the waves on screen. Gerstner waves: each moves water in circles, which gives the sharp
// crests and broad troughs of real wind waves. Time is in seconds, derived from the frame.

export type Wave = { dir: [number, number]; length: number; steep: number; phase: number };

const norm = (x: number, z: number): [number, number] => {
  const l = Math.hypot(x, z);
  return [x / l, z / l];
};

// Steepness Q per wave (sum < 1 so crests never fold over); amplitude = Q / k.
export const WAVES: Wave[] = [
  { dir: norm(1, 0.35), length: 64, steep: 0.2, phase: 0.0 },
  { dir: norm(0.85, -0.45), length: 37, steep: 0.19, phase: 1.7 },
  { dir: norm(0.55, 0.85), length: 21, steep: 0.17, phase: 4.1 },
  { dir: norm(1, -0.08), length: 13, steep: 0.15, phase: 2.6 },
  { dir: norm(0.3, 1), length: 8, steep: 0.12, phase: 5.3 },
  { dir: norm(-0.35, 0.95), length: 5, steep: 0.09, phase: 0.9 },
];

const G = 9.81;
const params = (w: Wave) => {
  const k = (2 * Math.PI) / w.length;
  return { k, c: Math.sqrt(G / k) };
};

// Displacement of the water surface point that started at (x, z).
export const gerstner = (x: number, z: number, t: number): [number, number, number] => {
  let dx = 0;
  let dy = 0;
  let dz = 0;
  for (const w of WAVES) {
    const { k, c } = params(w);
    const f = k * (w.dir[0] * x + w.dir[1] * z - c * t) + w.phase;
    const a = w.steep / k;
    dx += w.dir[0] * a * Math.cos(f);
    dy += a * Math.sin(f);
    dz += w.dir[1] * a * Math.cos(f);
  }
  return [dx, dy, dz];
};

// Surface height at (x, z): undo the horizontal drift with two fixed-point steps.
export const waveHeight = (x: number, z: number, t: number) => {
  let px = x;
  let pz = z;
  for (let i = 0; i < 3; i++) {
    const [dx, , dz] = gerstner(px, pz, t);
    px = x - dx;
    pz = z - dz;
  }
  return gerstner(px, pz, t)[1];
};

const f = (n: number) => n.toFixed(6);

// The same waves in GLSL: displacement, and the normal + Jacobian (foam where the surface pinches).
export const GERSTNER_GLSL = /* glsl */ `
vec3 gerstner(vec2 p, float t, float fade) {
  vec3 d = vec3(0.0);
${WAVES.map((w) => {
  const { k, c } = params(w);
  return `  { vec2 dir = vec2(${f(w.dir[0])}, ${f(w.dir[1])}); float k = ${f(k)}; float Q = ${f(w.steep)} * fade;
    float ph = k * (dot(dir, p) - ${f(c)} * t) + ${f(w.phase)}; float a = Q / k;
    d.x += dir.x * a * cos(ph); d.y += a * sin(ph); d.z += dir.y * a * cos(ph); }`;
}).join("\n")}
  return d;
}

void gerstnerNormal(vec2 p, float t, float fade, out vec3 n, out float jac) {
  vec3 tg = vec3(1.0, 0.0, 0.0);
  vec3 bn = vec3(0.0, 0.0, 1.0);
${WAVES.map((w) => {
  const { k, c } = params(w);
  return `  { vec2 dir = vec2(${f(w.dir[0])}, ${f(w.dir[1])}); float k = ${f(k)}; float Q = ${f(w.steep)} * fade;
    float ph = k * (dot(dir, p) - ${f(c)} * t) + ${f(w.phase)}; float s = sin(ph); float co = cos(ph);
    tg += vec3(-dir.x * dir.x * Q * s, dir.x * Q * co, -dir.x * dir.y * Q * s);
    bn += vec3(-dir.x * dir.y * Q * s, dir.y * Q * co, -dir.y * dir.y * Q * s); }`;
}).join("\n")}
  n = normalize(cross(bn, tg));
  jac = tg.x * bn.z - tg.z * bn.x;
}
`;

export const NOISE_GLSL = /* glsl */ `
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 5; i++) { v += a * vnoise(p); p = m * p; a *= 0.5; }
  return v;
}
float fbm3(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 3; i++) { v += a * vnoise(p); p = m * p; a *= 0.5; }
  return v;
}
`;

// Storm sky: dark moving cloud masses over a pale horizon band, lit from inside by lightning.
export const SKY_GLSL = /* glsl */ `
uniform float uTime;
uniform float uFlash;
uniform vec3 uFlashDir;
vec3 skyColor(vec3 dir) {
  float h = dir.y;
  vec3 horizon = vec3(0.26, 0.30, 0.34);
  vec3 zenith = vec3(0.028, 0.034, 0.046);
  vec3 col = mix(horizon, zenith, smoothstep(-0.02, 0.42, h));
  float hh = max(h, 0.0);
  vec2 uv = dir.xz / (hh + 0.1) * 0.9;
  float n = fbm(uv * 0.8 + vec2(uTime * 0.06, uTime * 0.025));
  float n2 = fbm(uv * 2.1 - vec2(uTime * 0.11, 0.0) + n);
  float cloud = smoothstep(0.32, 0.78, n * 0.75 + n2 * 0.45) * smoothstep(-0.04, 0.1, h);
  vec3 dark = vec3(0.03, 0.036, 0.048);
  vec3 lit = vec3(0.17, 0.19, 0.23);
  vec3 c = mix(dark, lit, smoothstep(0.45, 0.95, n2) * 0.8);
  col = mix(col, c, cloud * 0.92);
  // lightning: the clouds around the bolt light up, the whole sky lifts a little
  float near = pow(max(dot(dir, uFlashDir), 0.0), 8.0);
  float near2 = pow(max(dot(dir, uFlashDir), 0.0), 40.0);
  col += vec3(0.62, 0.68, 0.9) * uFlash * (near * 0.4 * (0.2 + cloud) + near2 * 1.2 * cloud + 0.05 * (0.3 + cloud));
  return col;
}
`;
