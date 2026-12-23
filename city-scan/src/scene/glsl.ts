export const COMMON = /* glsl */ `
precision highp float;
uniform float uTime; uniform vec2 uResolution;
uniform float uReveal; uniform float uScan; uniform float uScanA; uniform float uPower; uniform float uHeroDark; uniform float uMoon;

const vec3 EMBER = vec3(1., .30, .085);
const vec3 CYAN = vec3(.17, .80, .95);
const vec3 LAMP = vec3(1., .50, .20);

float h11(float p){ p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float h31(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1,0)), f.x), mix(h21(i + vec2(0,1)), h21(i + vec2(1,1)), f.x), f.y);
}
float fbm(vec2 p){
  float a = .5, s = 0.;
  for (int i = 0; i < 4; i++){ s += a * vnoise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= .5; }
  return s;
}

// Rust-coloured city glow under a low cloud deck, slate blue once the power is gone
vec3 horizonColor(){ return mix(vec3(.082, .034, .017), vec3(.020, .031, .056), uMoon); }
vec3 skyColor(vec3 d){
  float h = clamp(d.y, 0., 1.);
  vec3 lit = mix(vec3(.078, .034, .019), vec3(.012, .014, .027), smoothstep(.02, .34, h));
  vec3 dark = mix(vec3(.022, .034, .060), vec3(.009, .014, .027), smoothstep(0., .5, h));
  return mix(lit, dark, uMoon);
}
// Haze that is thick near the streets and thins out with altitude
vec3 haze(vec3 col, vec3 wp, vec3 cam){
  vec3 v = wp - cam; float d = length(v);
  const float k = 1. / 190.;
  float a = v.y * k;
  float avg = exp(-max(abs(cam.y), 0.) * k) * (abs(a) < 1e-3 ? 1. : (1. - exp(-a)) / a);
  float od = d * (.00058 * clamp(avg, 0., 1.5) + .00013);
  float f = 1. - exp(-od);
  vec3 tint = mix(vec3(.010, .012, .021), vec3(.105, .043, .020), clamp(avg * .8, 0., 1.));
  tint = mix(tint, vec3(.018, .028, .050), uMoon);
  tint = mix(tint, horizonColor(), smoothstep(1200., 5200., d));
  return mix(col, tint, f);
}

// Leading edge of the radar sweep, with a soft wake behind it
float sweep(float d, float lead, float wake){ return d < 0. ? exp(d / lead) : exp(-d / wake); }
// 1 where the grid still has power
float grid(vec2 p, float jitter){ return smoothstep(-8., 8., uPower - length(p) + jitter); }
`;

/** Buildings push up out of the ground as the ring passes them. */
export const RISE = /* glsl */ `
float riseSink(vec2 c, float top, float seed){
  float g = clamp((uReveal - length(c) * (1. + .05 * seed) - 8.) / (190. + top * .8), 0., 1.);
  g = 1. - pow(1. - g, 3.);
  return (1. - g) * (top + 16.); // 16 m more for tanks and plant rooms on the roof
}
`;
