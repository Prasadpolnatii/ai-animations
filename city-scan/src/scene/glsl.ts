export const COMMON = /* glsl */ `
precision highp float;
uniform float uTime;
uniform vec2 uResolution;
uniform vec3 uHazeLow;
uniform vec3 uHazeHigh;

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
// City glow on a low cloud deck. Used by the sky, by glass and by wet ground.
const vec3 HORIZON = vec3(.031, .034, .048);
vec3 skyColor(vec3 d){
  float h = clamp(d.y, 0., 1.);
  vec3 c = mix(HORIZON * 1.1, vec3(.015, .023, .044), smoothstep(0., .30, h));
  return mix(c, vec3(.008, .014, .032), smoothstep(.22, .95, h));
}
// Haze that is thick near the streets and thins out with altitude.
vec3 haze(vec3 col, vec3 wp, vec3 cam){
  vec3 v = wp - cam; float d = length(v);
  const float k = 1. / 210.;
  float a = v.y * k;
  float avg = exp(-max(cam.y, 0.) * k) * (abs(a) < 1e-3 ? 1. : (1. - exp(-a)) / a);
  float od = d * (.00062 * avg + .00016);
  float f = 1. - exp(-od);
  vec3 tint = mix(uHazeHigh, uHazeLow, clamp(avg * .75, 0., 1.));
  // Far away everything melts into the horizon, so the city has no visible end
  tint = mix(tint, HORIZON, smoothstep(1400., 6500., d));
  return mix(col, tint, f);
}
`;

/** Buildings push up out of the ground, starting at the landmark. */
export const RISE = /* glsl */ `
float riseSink(vec2 c, float top, float seed){
  float start = .25 + min(1.5, length(c) * .00085) + seed * .35;
  float g = clamp((uTime - start) / 1.25, 0., 1.);
  g = 1. - pow(1. - g, 4.);
  return (1. - g) * (top + 3.);
}
`;
