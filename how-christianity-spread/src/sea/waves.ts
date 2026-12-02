// One sea (from Jonah's storm, jonah/src/storm), shared by the ocean shader (GLSL) and the ship's
// buoyancy (JS), so the ship rides exactly the waves on screen. Gerstner waves: each moves water in
// circles, which gives the sharp crests and broad troughs of real wind waves. Time is in seconds.
// SEA_SCALE calms it from Jonah's gale to an ocean swell (the shader gets the same factor, uSea).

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

let SEA_SCALE = 1;
export const setSeaScale = (k: number) => {
  SEA_SCALE = k;
};
export const seaScale = () => SEA_SCALE;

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
    const a = (w.steep * SEA_SCALE) / k;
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

// The skies. Both declare the same uniforms (uTime, uFlash, uFlashDir, uSunDir) and define
// skyColor(dir), so the ocean reflects exactly the sky behind it. uSunDir is the sun (sunrise) or
// the moon (night).
const SKY_UNIFORMS = /* glsl */ `
uniform float uTime;
uniform float uFlash;
uniform vec3 uFlashDir;
uniform vec3 uSunDir;
`;

// Sunrise over the open Atlantic: a warm horizon, a low sun, thin clouds lit from below
export const SKY_SUNRISE_GLSL = SKY_UNIFORMS + /* glsl */ `
vec3 skyColor(vec3 dir) {
  float h = dir.y;
  vec3 hor = vec3(1.0, 0.5, 0.2);
  vec3 mid = vec3(0.62, 0.36, 0.34);
  vec3 zen = vec3(0.08, 0.14, 0.3);
  vec3 col = mix(hor, mid, smoothstep(0.0, 0.1, h));
  col = mix(col, zen, smoothstep(0.08, 0.5, h));
  float sd = max(dot(dir, uSunDir), 0.0);
  col += vec3(1.0, 0.52, 0.22) * pow(sd, 6.0) * 0.55 + vec3(1.0, 0.78, 0.5) * pow(sd, 60.0) * 1.1;
  col += vec3(1.0, 0.93, 0.78) * smoothstep(0.99925, 0.99965, sd) * 7.0;
  float hh = max(h, 0.0);
  vec2 uv = dir.xz / (hh + 0.12) * 0.7;
  float n = fbm(uv * 0.55 + vec2(uTime * 0.015, 0.0));
  float n2 = fbm(uv * 1.7 + n + vec2(uTime * 0.03, 0.0));
  float cloud = smoothstep(0.52, 0.86, n * 0.7 + n2 * 0.4) * smoothstep(0.0, 0.06, h) * (1.0 - smoothstep(0.3, 0.7, h));
  vec3 cc = mix(vec3(0.32, 0.2, 0.26), vec3(1.0, 0.58, 0.3), pow(sd, 2.5));
  col = mix(col, cc, cloud * 0.75);
  if (h < 0.0) col = mix(col, hor * 0.55, smoothstep(0.0, -0.25, h));
  return col;
}
`;

// Night at sea: deep blue-black, a faint veiled moon behind thin cloud, a few stars
export const SKY_NIGHT_GLSL = SKY_UNIFORMS + /* glsl */ `
vec3 skyColor(vec3 dir) {
  float h = dir.y;
  vec3 col = mix(vec3(0.05, 0.065, 0.095), vec3(0.006, 0.01, 0.02), smoothstep(-0.02, 0.4, h));
  float md = max(dot(dir, uSunDir), 0.0);
  col += vec3(0.3, 0.37, 0.5) * pow(md, 24.0) * 0.3 + vec3(0.75, 0.78, 0.86) * smoothstep(0.99975, 0.99988, md) * 0.9;
  vec2 sp = dir.xz / (max(h, 0.0) + 0.05) * 70.0;
  float star = step(0.9972, hash12(floor(sp))) * smoothstep(0.06, 0.3, h);
  col += vec3(0.75, 0.78, 0.85) * star * 0.5;
  float n = fbm(dir.xz / (max(h, 0.0) + 0.1) * 0.8 + vec2(uTime * 0.01, 0.0));
  col = mix(col, vec3(0.018, 0.022, 0.032), smoothstep(0.48, 0.8, n) * 0.75 * smoothstep(0.0, 0.1, h));
  return col;
}
`;
