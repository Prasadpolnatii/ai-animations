// Every picture in the film is drawn by these programs. Distances are kilometres; `uEye` and all
// positions are in the site frame (x east, y up, z south, origin on the ground at the site).

const COMMON = `
const float PI = 3.14159265358979;
const float R = 6371.0088;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float hash3(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float noise3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash3(i), hash3(i + vec3(1,0,0)), f.x), mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x), mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm3(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * noise3(p); p = p * 2.03 + 7.1; a *= .5; } return s; }
`;

// Light scattered by the air between the camera and whatever is behind it: blue, paling toward a low sun.
const AIR = `
uniform vec3 uSun; uniform float uAirH; uniform float uAirD; uniform vec3 uAirCool; uniform vec3 uAirWarm;
vec4 air(vec3 o, vec3 d, float far) {
  float top = R + uAirH * 7.;
  float b = dot(o, d), q = b * b - (dot(o, o) - top * top);
  if (q < 0.) return vec4(0, 0, 0, 1);
  q = sqrt(q);
  float t0 = max(-b - q, 0.), t1 = min(-b + q, far);
  if (t1 <= t0) return vec4(0, 0, 0, 1);
  bool inside = t0 == 0.;
  float mu = dot(d, uSun), tau = 0., high = mix(1., .22, smoothstep(.0, .22, dot(d, normalize(o))));   // gold stays at the horizon
  vec3 sum = vec3(0);
  const int N = 8;
  float seed = .5;
  for (int i = 0; i < N; i++) {
    float x = (float(i) + seed) / float(N);
    float t = inside ? x * x : x, w = (inside ? 2. * x : 1.) / float(N) * (t1 - t0);
    vec3 p = o + d * (t0 + t * (t1 - t0));
    float l = length(p), rho = exp(-max(l - R, 0.) / uAirH) * uAirD * w;
    float day = dot(p / l, uSun);
    float lit = smoothstep(-.16, .22, day);
    float low = 1. - smoothstep(.0, .5, day);
    float w2 = clamp(low * (.02 + .30 * smoothstep(.3, 2.4, tau) + .95 * pow(max(mu, 0.), 3.)) * high, 0., 1.);
    vec3 c = mix(uAirCool, uAirWarm, w2) * (1. + 1.3 * w2);
    c += uAirWarm * pow(max(mu, 0.), 30.) * (.5 + low);
    tau += rho;
    sum += c * lit * rho * exp(-tau);
  }
  return vec4(sum, exp(-tau));
}`;

export const EARTH_VS = `
in vec3 aPos; in vec2 aA; in vec2 aB;               // aA = mercator offset from the site, aB = height km, distance km
uniform mat4 uVP; uniform vec3 uEye; uniform float uExag; uniform float uLift;
out vec3 vP; out vec3 vUp; out vec2 vMerc; out float vRing; out float vH;
void main() {
  vUp = normalize(aPos + vec3(0, 6371.0088, 0));
  vP = aPos + vUp * (aB.x * uExag + uLift);
  vMerc = aA; vRing = aB.y; vH = aB.x;
  gl_Position = uVP * vec4(vP - uEye, 1);
}`;

// Reads the satellite picture, its relief and the water mask at one point of the globe,
// from the finest picture that covers it.
const GROUND = `
uniform sampler2D uGlobeCol; uniform sampler2D uGlobeRel; uniform sampler2D uGlobeWat; uniform sampler2D uMed; uniform sampler2D uCloud;
uniform sampler2DArray uSiteCol; uniform sampler2DArray uSiteRel; uniform sampler2DArray uSiteWat;
uniform float uSpan[6]; uniform mat3 uToEarth; uniform vec2 uSiteTone;
struct Ground { vec3 col; vec3 rel; float wat; vec2 uv; };
Ground ground(vec3 up, vec2 merc) {
  Ground g;
  vec3 d = uToEarth * up, dx = dFdx(d), dy = dFdy(d);
  float rr = max(dot(d.xy, d.xy), 1e-7), cz = sqrt(max(1. - d.z * d.z, 1e-6));
  float lon = atan(d.y, d.x), lat = asin(clamp(d.z, -1., 1.));
  g.uv = vec2(lon / (2. * PI) + .5, .5 - lat / PI);
  vec2 gx = vec2((d.x * dx.y - d.y * dx.x) / rr / (2. * PI), -dx.z / cz / PI);
  vec2 gy = vec2((d.x * dy.y - d.y * dy.x) / rr / (2. * PI), -dy.z / cz / PI);
  float ll = degrees(lon), la = degrees(lat);
  g.col = textureGrad(uGlobeCol, g.uv, gx, gy).rgb;
  vec2 m = vec2((ll + 30.) / 90., (72. - la) / 74.);
  vec2 e = smoothstep(vec2(0), vec2(.02), m) * smoothstep(vec2(0), vec2(.02), 1. - m);
  if (e.x * e.y > 0.) g.col = mix(g.col, textureGrad(uMed, m, gx * vec2(4., 180. / 74.), gy * vec2(4., 180. / 74.)).rgb, e.x * e.y);
  g.rel = textureGrad(uGlobeRel, g.uv, gx, gy).rgb;
  g.wat = textureGrad(uGlobeWat, g.uv, gx, gy).r;
  vec2 mx = dFdx(merc), my = dFdy(merc);
  float left = 1.;
  vec3 col = vec3(0), rel = vec3(0); float wat = 0.;
  for (int i = 0; i < 6 && left > .001; i++) {
    vec2 u = .5 + merc * uSpan[i];
    float k = max(abs(u.x - .5), abs(u.y - .5));
    float a = left * (1. - smoothstep(.40, .49, k));
    if (a <= 0.) continue;
    vec3 q = vec3(u, float(i));
    vec2 ax = mx * uSpan[i], ay = my * uSpan[i];
    col += a * textureGrad(uSiteCol, q, ax, ay).rgb;
    rel += a * textureGrad(uSiteRel, q, ax, ay).rgb;
    wat += a * textureGrad(uSiteWat, q, ax, ay).r;
    left -= a;
  }
  g.col = (1. - left) * uSiteTone.y * pow(col / max(1. - left, 1e-3), vec3(uSiteTone.x)) + left * g.col; g.rel = rel + left * g.rel; g.wat = wat + left * g.wat;
  return g;
}
// Land keeps the satellite's own colour, balanced: the pictures run orange over desert and neon over forest,
// so red is held close to green, and leaves are calmed to a real green. The sea is painted from its real depth.
uniform vec3 uStone[4]; uniform vec3 uSea[4];
vec3 inkLand(vec3 c) {
  float lead = c.g - max(c.r, c.b), leaf = max(smoothstep(-.02, .09, lead), smoothstep(.0, .22, lead / (c.g + .02)));
  vec3 a = pow(c, vec3(2.2));
  a.r -= max(a.r - a.g * 1.24, 0.) * .72; a.b += max(a.g * .66 - a.b, 0.) * .55;     // orange back to sand
  float l = dot(a, vec3(.26, .64, .10));
  vec3 dry = mix(vec3(l), a, .86);
  vec3 wet = mix(l * vec3(.92, 1.08, .40), a, .42);
  dry *= vec3(1.03, .985, .96) * mix(1., .52, smoothstep(.12, .75, l)); wet *= 1.18;
  return mix(dry, wet, leaf);                   // hold back the brightest deserts
}
vec3 inkSea(float w) {   // w: 0 shore .. 1 abyss
  vec3 c = mix(uSea[0], uSea[1], smoothstep(.0, .13, w)); c = mix(c, uSea[2], smoothstep(.10, .45, w)); return mix(c, uSea[3], smoothstep(.4, .95, w));
}`;

export const EARTH_FS = `
in vec3 vP; in vec3 vUp; in vec2 vMerc; in float vRing; in float vH;
out vec4 o;
${COMMON}${AIR}${GROUND}
uniform vec3 uEye; uniform float uTime; uniform float uSunPower; uniform float uRelief; uniform vec3 uAxis; uniform float uCloudShade; uniform float uCloudTurn;
uniform float uAmbient; uniform float uGlobeMix;
uniform vec4 uRing[4]; uniform vec3 uRingCol[4];     // radius, half width, power, trail (km)
uniform sampler2D uRegion; uniform float uRegionSpan; uniform vec3 uRegionPower; uniform vec3 uRegionCol[3];
uniform vec4 uLamps[24]; uniform float uLampPower;
uniform float uRingLand; uniform vec4 uRock; uniform vec3 uFocus;                                  // spotlight on the ground: radius km, softness, how dark outside
// Sea surface slope from sixteen travelling waves; waves smaller than a pixel fade out.
vec2 waves(vec2 p, float px, float t) {
  vec2 s = vec2(0); float a = .055, k = 2. * PI / .42, th = .6;
  for (int i = 0; i < 16; i++) {
    vec2 d = vec2(cos(th), sin(th));
    float keep = 1. - smoothstep(.05, .30, px * k / (2. * PI));
    if (keep > 0.) {
      float ph = dot(p, d) * k + t * sqrt(9.81e-3 * k) + float(i) * 1.7;
      s += d * a * cos(ph) * exp(sin(ph) - 1.) * keep; p += d * a / k * sin(ph) * .9;
    }
    k *= 1.31; a *= .93; th += 2.39996 + .3 * float(i % 3);
  }
  return s;
}
void main() {
  vec3 up = normalize(vUp);
  Ground g = ground(up, vMerc);
  vec3 toEye = uEye - vP; float dist = length(toEye); vec3 v = toEye / dist;
  float sea = smoothstep(.025, .05, g.wat) * (1. - smoothstep(.004, .02, vH) * step(vRing, 40.));
  vec3 east = normalize(cross(uAxis, up)), north = cross(up, east);
  vec2 t = (g.rel.rg * 2. - 1.); vec2 slope = t / sqrt(max(1. - t * t, .02)) * uRelief;
  float px = length(fwidth(vP.xz));
  float sunUp = dot(up, uSun), day = smoothstep(-.10, .16, sunUp), cloud = 0.;
  if (uCloudShade > 0.) {
    vec2 cu = g.uv + vec2(uCloudTurn, 0.) + vec2(dot(uSun, east), -dot(uSun, north)) * .0022;
    cloud = textureLod(uCloud, vec2(fract(cu.x), cu.y), 1.5).r * uCloudShade;
  }
  vec3 warm = mix(vec3(1., .80, .58), vec3(1., .965, .90), smoothstep(.02, .40, sunUp));
  vec3 c;
  // land: finer than the satellite can see, scrub and stones break up the ground, and steep faces are bare rock
  vec3 land = inkLand(g.col); float steep = length(t / sqrt(max(1. - t * t, .02)));
  if (px < .05 && sea < 1.) {
    vec2 q = vP.xz, d = vec2(.0035, 0.); vec3 k = vec3(34., 95., 270.);
    vec3 w = vec3(.5, .3, .2) * (1. - smoothstep(vec3(.25), vec3(.7), px * k));
    #define SCRUB(p) (w.x * noise((p) * k.x) + w.y * noise((p) * k.y + 3.1) + w.z * noise((p) * k.z + 9.7))
    float leaf = smoothstep(-.02, .09, g.col.g - max(g.col.r, g.col.b)), h = SCRUB(q), all = w.x + w.y + w.z + 1e-4;
    slope += vec2(h - SCRUB(q + d.xy), SCRUB(q + d.yx) - h) * mix(1.1, 2.6, leaf);
    land *= 1. + (h / all - .5) * mix(.75, 1.25, leaf) * min(all * 1.4, 1.);
    if (uRingLand > .5) {                              // the hills of Judaea: thin green on the darker ground
      float herb = smoothstep(.46, .66, .6 * noise(q * 5.) + .4 * noise(q * 23. + 4.)) * (1. - smoothstep(.10, .42, dot(land, vec3(.26, .64, .10))));
      land = mix(land, vec3(.105, .115, .050) * (.6 + .9 * h / all), herb * .62);
      land.r = mix(land.r, min(land.r, land.g * 1.13), 1. - smoothstep(.02, .05, px));   // bare earth in the shade: brown, not red
    }
    float bare = smoothstep(.62, 1.15, steep + (h / all - .5) * .5) * uRock.w;
    land = mix(land, uRock.rgb * (.55 + .9 * h / all), bare);
  }
  vec3 n = normalize(up + east * slope.x + north * slope.y);
  float dif = max(dot(n, uSun), 0.) * smoothstep(-.02, .08, sunUp), wrap = max(dot(n, uSun) * .5 + .5, 0.);
  float open = mix(.55, 1.25, g.rel.b);
  vec3 sky = mix(uAirCool, vec3(1), .25);
  c = land * (warm * dif * uSunPower * (1. - .7 * cloud) + sky * uAmbient * wrap * day + uAmbient * .10) * open;
  c += land * uAirWarm * pow(1. - max(dot(up, v), 0.), 4.) * .25 * day;
  // sea
  if (sea > 0.) {
    vec2 w = waves(vP.xz, px, uTime);
    vec3 e2 = east, n2 = north;
    float far = smoothstep(.02, 6., px);
    vec3 m = normalize(up + vec3(w.x, 0., w.y) + (e2 * slope.x + n2 * slope.y) * .16 * far);
    vec3 refl = reflect(-v, m); refl = normalize(refl + up * max(0., .03 - dot(refl, up)));
    float nv = max(dot(m, v), .0), fres = .02 + .98 * pow(1. - nv, 5.) * mix(1., .55, far);
    float h = clamp(dot(refl, up), 0., 1.);
    vec3 dome = mix(mix(uAirCool, uAirWarm, .55 * pow(max(dot(refl, uSun), 0.), 2.) * (1. - smoothstep(.0, .6, sunUp))), uAirCool * .28, pow(h, .5)) * .8 * day;
    float mid = smoothstep(.02, .22, px), rough = mix(mix(260., 60., mid), 42., far);   // from high up the glitter spreads out and dims
    float glint = pow(max(dot(refl, uSun), 0.), rough) * mix(mix(9., .75, mid), .10, far) * day * (1. - .8 * cloud);
    float deepness = clamp((g.wat - .0627) / .9373, 0., 1.);
    vec3 body = inkSea(deepness) * (.10 + 1.0 * day * (.35 + .65 * max(sunUp, 0.)) * (1. + dot(slope, vec2(.55, .55)) * far * .9)) * (1. - .55 * cloud);
    vec3 shoal = mix(uSea[0] * .85, uSea[1], smoothstep(.0, .10, deepness)); shoal = mix(shoal, mix(uSea[2], uSea[3], .45), smoothstep(.05, .30, deepness));
    body = mix(body, shoal * (.22 + 1.15 * max(sunUp, 0.)) * day * 1.35, (1. - far) * .85);
    body *= 1. + 1.4 * max(dot(w, normalize(vec2(uSun.x, uSun.z) + 1e-4)), -.35) * (1. - far);
    vec3 s = mix(body, dome, fres) + warm * glint * uSunPower * .35;
    // surf: a soft broken line where the sea is shallowest
    float surf = (1. - smoothstep(.066, .088, g.wat)) * smoothstep(.45, .75, noise(vP.xz * 26. + uTime * .25)) * (1. - smoothstep(.02, .12, px)) * (1. - smoothstep(.001, .006, vH));
    s += vec3(1., .93, .84) * surf * .55 * day;
    c = mix(c, s, sea);
  }
  // light painted on the ground: rings, regions, village lamps, a spotlight
  vec3 add = vec3(0);
  for (int i = 0; i < 4; i++) {
    vec4 q = uRing[i]; if (q.z <= 0.) continue;
    float d = vRing - q.x, w = max(q.y, px * 1.1);
    float line = exp(-d * d / (w * w)), inside = d < 0. ? exp(d / max(q.w, 1e-3)) : 0.;
    add += uRingCol[i] * q.z * (line + .16 * inside) * mix(uRingLand, 1., sea);
  }
  if (uRegionPower.x + uRegionPower.y + uRegionPower.z > 0.) {
    vec2 u = .5 + vMerc * uRegionSpan; float inside = 0.;
    if (max(abs(u.x - .5), abs(u.y - .5)) < .5) {
      vec3 m = texture(uRegion, u).rgb;
      vec3 edge = exp(-pow(abs(m - .5) * 7., vec3(1.35))), fill = smoothstep(.45, .6, m);
      for (int i = 0; i < 3; i++) inside = max(inside, fill[i] * uRegionPower[i]);
      for (int i = 0; i < 3; i++) { float p = uRegionPower[i]; add += uRegionCol[i] * p * (edge[i] * 1.5 + fill[i] * .16); c = mix(c, c * (.7 + uRegionCol[i] * .9), p * fill[i] * .55); }
    }
    c *= mix(1., mix(.42, .92, inside), max(uRegionPower.x, uRegionPower.y) * (1. - sea * .6));   // the rest of the land steps back
  }
  if (uLampPower > 0.) for (int i = 0; i < 24; i++) { vec2 d = vP.xz - uLamps[i].xy; add += vec3(1., .74, .42) * uLampPower * uLamps[i].z * (exp(-dot(d, d) / 2.2e-4) * 1.6 + exp(-dot(d, d) / 5e-3) * .10); }
  c += add * (sea > .5 ? .8 : 1.);
  if (uFocus.z > 0.) c *= 1. - uFocus.z * smoothstep(uFocus.x, uFocus.x + uFocus.y, vRing);
  vec4 a = air(uEye + vec3(0, R, 0), -v, dist);
  o = vec4(c * a.a + a.rgb, 1);
}`;

export const CLOUD_FS = `
in vec3 vP; in vec3 vUp; in vec2 vMerc; in float vRing; in float vH;
out vec4 o;
${COMMON}${AIR}
uniform sampler2D uCloud; uniform mat3 uToEarth; uniform vec3 uEye; uniform float uCloudPower; uniform float uCloudTurn; uniform float uSunPower; uniform vec3 uAxis; uniform float uTime;
void main() {
  vec3 up = normalize(vUp), d = uToEarth * up, dx = dFdx(d), dy = dFdy(d);
  float rr = max(dot(d.xy, d.xy), 1e-7), cz = sqrt(max(1. - d.z * d.z, 1e-6));
  vec2 uv = vec2(fract(atan(d.y, d.x) / (2. * PI) + .5 + uCloudTurn), .5 - asin(clamp(d.z, -1., 1.)) / PI);
  vec2 gx = vec2((d.x * dx.y - d.y * dx.x) / rr / (2. * PI), -dx.z / cz / PI), gy = vec2((d.x * dy.y - d.y * dy.x) / rr / (2. * PI), -dy.z / cz / PI);
  float a = textureGrad(uCloud, uv, gx, gy).r;
  float px = length(fwidth(vP));
  float fine = fbm3(d * 900.) * .6 + fbm3(d * 5200. + 3.) * .4;                    // the map has 10 km pixels; break them up close
  float near = 1. - smoothstep(2., 14., px);
  a = mix(a, smoothstep(.18, .8, a * (.45 + 1.25 * fine)), near);
  vec3 east = normalize(cross(uAxis, up)), north = cross(up, east), v = uEye - vP; float dist = length(v); v /= dist;
  vec2 s2 = vec2(dot(uSun, east), -dot(uSun, north)) * .0016;
  float side = a - textureLod(uCloud, vec2(fract(uv.x + s2.x), uv.y + s2.y), .5).r;
  float sunUp = dot(up, uSun), day = smoothstep(-.14, .12, sunUp);
  vec3 warm = mix(vec3(1., .74, .56), vec3(1., .98, .95), smoothstep(.0, .35, sunUp));
  vec3 c = warm * uSunPower * .30 * day * clamp(.62 + side * 1.1, .15, 1.4) + uAirCool * .10 * day;
  a *= smoothstep(.10, .34, a);                                                       // no lone specks
  float al = a * uCloudPower * smoothstep(.02, .32, dot(up, v)) ;
  vec4 h = air(uEye + vec3(0, R, 0), -v, dist);
  o = vec4((c * h.a + h.rgb) * al, al);
}`;

export const SKY_FS = `
in vec2 vUv; out vec4 o;
${COMMON}${AIR}
uniform vec3 uEye; uniform mat3 uRay; uniform vec4 uLens; uniform mat3 uToEarth; uniform float uStars; uniform float uSunDisc; uniform float uWisp; uniform float uTime;
void main() {
  vec3 d = normalize(uRay * vec3((vUv * 2. - 1. - uLens.zw) * uLens.xy, 1.));
  vec3 oc = uEye + vec3(0, R, 0);
  vec4 a = air(oc, d, 1e6);
  vec3 c = vec3(0), e = uToEarth * d;
  for (int k = 0; k < 2; k++) {                       // stars, two sizes
    float s = k == 0 ? 150. : 320.; vec3 q = e * s, id = floor(q); float h = hash3(id + float(k) * 9.);
    if (h > .985) { vec3 f = fract(q) - .5 - (vec3(hash3(id + 1.), hash3(id + 2.), hash3(id + 3.)) - .5) * .5; float r = dot(f, f);
      c += mix(vec3(1., .92, .82), vec3(.78, .90, 1.), hash3(id + 4.)) * exp(-r * (k == 0 ? 90. : 60.)) * (h - .985) / .015 * (k == 0 ? 1.8 : .8); }
  }
  float band = fbm3(e * 3. + 2.); float g = exp(-pow(dot(e, normalize(vec3(.42, -.55, .72))) * 3.2, 2.));
  c += (vec3(.10, .10, .12) * g * band * band * 1.6 + vec3(.006, .012, .026) * g) * .35;
  c *= uStars;
  float mu = dot(d, uSun);
  c += vec3(1., .88, .68) * (smoothstep(.99985, .99995, mu) * 60. + pow(max(mu, 0.), 900.) * 3.) * uSunDisc;
  c = c * a.a + a.rgb;
  if (uWisp > 0. && d.y > .004) {                      // broken cloud six kilometres up, lit from the sun's side
    float far = 6. / d.y; vec2 p = (uEye.xz + d.xz * far) * vec2(.050, .085) + uTime * .004;
    float n = 0., k = .5; vec2 q = p; for (int i = 0; i < 6; i++) { n += k * noise(q); q = mat2(1.6, 1.2, -1.2, 1.6) * q + 3.7; k *= .5; }
    vec2 sd = normalize(uSun.xz + 1e-4); float n2 = noise(p + sd * .55) * .5 + noise(p * 2. + sd * .9 + 3.7) * .25;
    float dens = smoothstep(.46, .78, n) * exp(-far / 95.) * smoothstep(.004, .05, d.y);
    float up = smoothstep(-.10, .20, uSun.y), low = 1. - smoothstep(.05, .45, uSun.y);
    vec3 lit = mix(vec3(1., .97, .93), uAirWarm * 1.15, low) * (.16 + .62 * clamp(1.15 - n2 * 1.5, 0., 1.)) * (.12 + .95 * up) * (1. + 1.6 * low * pow(max(mu, 0.), 6.));
    c = mix(c, lit + uAirCool * .12 * up, dens * uWisp * .85);
  }
  o = vec4(c, 1);
}`;

export const SCREEN_VS = `in vec2 aPos; out vec2 vUv; void main(){ vUv = aPos * .5 + .5; gl_Position = vec4(aPos, 1., 1.); }`;

// Glowing ribbons drawn through space: the routes and the hole through the planet.
export const LINE_VS = `
in vec3 aPos; in vec3 aA; in vec2 aB;                 // position, next position, (side, share of the length)
uniform mat4 uVP; uniform vec3 uEye; uniform vec2 uPx; uniform float uWidth; uniform float uMinKm;
out float vS; out float vT; out vec3 vP;
void main() {
  vec4 a = uVP * vec4(aPos - uEye, 1), b = uVP * vec4(aA - uEye, 1);
  vec2 d = b.xy / max(b.w, 1e-4) - a.xy / max(a.w, 1e-4); d *= uPx; float l = length(d); d = l > 1e-5 ? d / l : vec2(1, 0);
  float half_ = max(uWidth, uMinKm * uPx.y * .5 / max(a.w, 1e-3));
  a.xy += vec2(-d.y, d.x) * aB.x * half_ / uPx * 2. * a.w;
  vS = aB.x; vT = aB.y; vP = aPos; gl_Position = a;
}`;
export const LINE_FS = `
in float vS; in float vT; in vec3 vP; out vec4 o;
uniform vec3 uCol; uniform float uHead; uniform float uTail; uniform float uPower; uniform float uDash; uniform float uFlow; uniform float uFloor;
void main() {
  if (vT > uHead) discard;
  float tip = max(smoothstep(0., .012, uHead - vT), .02), core = exp(-vS * vS * 55. / tip), halo = exp(-vS * vS * 5.5) * .16;
  float back = uTail > 0. ? max(exp((vT - uHead) / uTail), uFloor) : 1.;
  float hot = exp((vT - uHead) * 90.) * 2.2;
  float dash = uDash > 0. ? smoothstep(.42, .5, abs(fract(vT * uDash - uFlow) - .5) + .12) : 1.;
  vec3 c = (mix(uCol, vec3(1., .96, .88), core * .45) * core * 1.5 + uCol * halo) * (back * dash + hot) * uPower;
  o = vec4(c, 0.);
}`;

export const GLOW_VS = `
in vec2 aPos; uniform mat4 uVP; uniform vec3 uEye; uniform vec3 uAt; uniform float uSize; uniform vec2 uPx; out vec2 vQ;
void main(){ vQ = aPos; vec4 p = uVP * vec4(uAt - uEye, 1); p.xy += aPos * uSize / uPx * 2. * p.w; gl_Position = p; }`;
export const GLOW_FS = `
in vec2 vQ; out vec4 o; uniform vec3 uCol; uniform float uPower; uniform float uStar;
void main(){ float r = length(vQ); if (r > 1.) discard;
  float g = exp(-r * r * 60.) * 3. + exp(-r * 7.) * .75 * (1. - r);
  g += uStar * exp(-abs(vQ.y) * 90.) * exp(-abs(vQ.x) * 5.) * .8 * (1. - r);
  o = vec4(mix(uCol, vec3(1), exp(-r * r * 90.)) * g * uPower, 0.); }`;

// The planet as glass: the continents front and back, with the light of the hole inside.
export const GLASS_FS = `
in vec3 vP; in vec3 vUp; in vec2 vMerc; in float vRing; in float vH; out vec4 o;
${COMMON}${AIR}${GROUND}
uniform vec3 uEye; uniform float uFront; uniform float uGlass; uniform vec3 uAxis;
void main() {
  vec3 up = normalize(vUp), v = normalize(uEye - vP); Ground g = ground(up, vMerc);
  float sea = smoothstep(.03, .10, g.wat), nv = abs(dot(up, v)), rim = pow(1. - nv, 3.);
  float coast = 1. - smoothstep(.0, .5, abs(sea - .5));
  vec3 land = inkLand(g.col) * 1.7 + uStone[2] * .05;
  vec3 c = mix(land * (uFront > 0. ? .85 : .5), uSea[1] * .10, sea) + vec3(.55, .80, 1.) * coast * (uFront > 0. ? .55 : .22) + uAirCool * rim * (uFront > 0. ? .9 : .2);
  vec2 ll = vec2(g.uv.x * 24., g.uv.y * 12.); vec2 gr = abs(fract(ll - .5) - .5) / max(fwidth(ll), 1e-4);
  c += uSea[0] * .16 * (1. - min(min(gr.x, gr.y), 1.)) * nv;
  float a = mix(uFront > 0. ? .62 : .40, uFront > 0. ? .10 : .05, sea) + rim * .35;
  o = vec4(c * uGlass, clamp(a, 0., .95) * uGlass);
}`;

// Place names lying on the ground.
export const DECAL_VS = `
in vec2 aPos; uniform mat4 uVP; uniform vec3 uEye; uniform vec3 uO; uniform vec3 uX; uniform vec3 uY; uniform vec2 uSize; uniform float uLift; out vec2 vUv; out vec3 vP;
void main(){ vec3 p = uO + uX * aPos.x * uSize.x * .5 + uY * aPos.y * uSize.y * .5; vec3 c = p + vec3(0, 6371.0088, 0); float r = length(uO + vec3(0, 6371.0088, 0));
  p += c * (r / length(c) - 1.) + normalize(c) * uLift; vP = p; vUv = vec2(aPos.x * .5 + .5, .5 - aPos.y * .5); gl_Position = uVP * vec4(p - uEye, 1); }`;
export const DECAL_FS = `
in vec2 vUv; in vec3 vP; out vec4 o; uniform sampler2D uText; uniform vec3 uCol; uniform float uPower; uniform float uReveal; uniform float uShade;
void main(){ vec4 t = texture(uText, vUv); float k = smoothstep(vUv.x - .08, vUv.x + .02, uReveal * 1.12);
  float a = uShade > 0. ? t.g * .92 : t.r; vec3 c = uShade > 0. ? vec3(0) : uCol * mix(1.3, 2.4, t.b) ; a *= k * uPower; if (a < .004) discard; o = vec4(c * a, a); }`;

// Jerusalem's real buildings. With uShadow = 1 the same mesh is pressed flat along the sun's rays.
export const CITY_VS = `
in vec4 aPos; in vec2 aA;                             // x, z (km), ground km, height km; shade, kind
uniform mat4 uVP; uniform vec3 uEye; uniform vec3 uSun; uniform float uExag; uniform float uGrow; uniform float uShadow;
out vec3 vP; out float vHt; out vec2 vA;
void main(){
  float h = max(aPos.w, 0.) * uGrow * uExag; vec2 p = aPos.xy;
  vec2 fall = -uSun.xz / max(uSun.y, .02); fall *= min(1., 2.6 / max(length(fall), 1e-3));
  float y = aPos.z * uExag + h;
  if (uShadow > 0.) { p += fall * h; y = (aPos.z + .0045) * uExag; }
  vP = vec3(p.x, y - dot(p, p) / 12742., p.y); vHt = aPos.w * uGrow; vA = aA; gl_Position = uVP * vec4(vP - uEye, 1); }`;
export const CITY_FS = `
in vec3 vP; in float vHt; in vec2 vA; out vec4 o;
${COMMON}${AIR}
uniform vec3 uEye; uniform float uShadow; uniform float uSunPower; uniform float uAmbient; uniform vec3 uStone[4]; uniform float uWall; uniform vec3 uFocus;
// how much of a pixel (w wide) lies between a and b: soft edges, so small windows do not sparkle when the camera moves
float cover(float f, float a, float b, float w) { return clamp((min(f + w * .5, b) - max(f - w * .5, a)) / w, 0., 1.); }
void main(){
  vec3 v = uEye - vP; float dist = length(v); v /= dist;
  if (uShadow > 0.) { o = vec4(mix(vec3(.020, .013, .016), uAirCool * .10, clamp(dist * .03, 0., 1.)) + .004, 1); return; }
  vec3 n = normalize(cross(dFdx(vP), dFdy(vP))); if (dot(n, v) < 0.) n = -n;
  float roof = smoothstep(.6, .9, n.y), old = step(.5, vA.y);
  float dif = max(dot(n, uSun), 0.) * smoothstep(-.02, .06, uSun.y);
  vec3 warm = mix(vec3(1., .80, .58), vec3(1., .965, .90), smoothstep(.02, .40, uSun.y));
  vec3 stone = mix(mix(uStone[1], uStone[2], .15 + .75 * vA.x), mix(uStone[2], uStone[3], .10 + .6 * vA.x) * vec3(1.02, .97, .86), old);
  bool tree = vA.y > 4., dome = vA.y > 2.5 && !tree; float px = length(fwidth(vP));
  stone *= vec3(1.08, 1., .87) * (.84 + .34 * hash(vec2(vA.x * 91.7, floor(vA.x * 255.) * .37)));
  if (!tree && !dome) {                                // what a house has: rows of windows, and tanks, heaters and patched plaster on the roof
    vec3 along_ = normalize(vec3(-n.z, 0., n.x) + 1e-5); vec2 w = vec2(dot(vP, along_) / .0036, vHt / .0032), id = floor(w), f = fract(w);
    vec2 fw = max(fwidth(w), 1e-4); float wall = 1. - roof, near = 1. - smoothstep(.22, .50, max(fw.x, fw.y));
    float pane = cover(f.x, .32, .66, fw.x) * cover(f.y, .30, .74, fw.y) * smoothstep(.0018, .0026, vHt) * step(.22, hash(id + vA.x * 57.));
    stone *= 1. - .60 * mix(.12, pane, near) * wall;     // too far away to see a window, only their average
    vec2 q = vP.xz / .0042; float e = px / .0042, tank = step(.80, hash(floor(q) + 7.)) * (1. - smoothstep(.30 - e, .30 + e, length(fract(q) - .5))) * (1. - smoothstep(.10, .30, e));
    float patch_ = noise(vP.xz * 190.) * .6 + noise(vP.xz * 620.) * .4;
    stone *= mix(1., (.74 + .52 * patch_) * mix(1., mix(1.35, .5, step(.93, hash(floor(q) + 3.))), tank), roof);
  }
  if (dome) stone = vec3(1., .62, .18);
  if (tree) stone = mix(vec3(.060, .082, .030), vec3(.150, .165, .078), vA.x) * (.7 + .6 * noise(vP.xz * 900. + vHt * 700.));
  float ao = mix(.38, 1., smoothstep(0., .011, vHt)); ao = mix(ao, 1., roof); if (tree) { ao = .55 + .45 * smoothstep(.001, .005, vHt); roof = .5; }
  vec3 c = stone * (warm * dif * uSunPower * mix(.8, 1., roof) + mix(uAirCool, vec3(1), .25) * uAmbient * (.55 + .45 * n.y) + uAmbient * .12) * ao;
  if (dome) { vec3 r = reflect(-v, n); c += vec3(1., .72, .30) * pow(max(dot(r, uSun), 0.), 24.) * 5. + vec3(1., .5, .1) * .25; }
  if (old > .5 && vA.y < 1.5) c += vec3(1., .74, .42) * uWall * .06 * (.4 + .6 * vA.x) * ao;
  if (vA.y > 1.5 && vA.y < 2.5) c += vec3(1., .80, .48) * uWall * (.30 + 1.4 * smoothstep(.004, .013, vHt));
  if (uFocus.z > 0.) c *= 1. - uFocus.z * smoothstep(uFocus.x, uFocus.x + uFocus.y, length(vP.xz));
  vec4 a = air(uEye + vec3(0, R, 0), -v, dist); o = vec4(c * a.a + a.rgb, 1); }`;

// The Duff, a small wooden ship on a very large sea.
export const SHIP_VS = `
in vec3 aPos; in vec3 aA; in vec3 aB; uniform mat4 uVP; uniform vec3 uEye; uniform vec3 uO; uniform mat3 uM; out vec3 vN; out vec3 vC; out vec3 vL; out vec3 vP;
void main(){ vN = uM * aA; vC = aB; vL = aPos; vP = uO + uM * aPos; gl_Position = uVP * vec4(vP - uEye, 1); }`;
export const SHIP_FS = `
in vec3 vN; in vec3 vC; in vec3 vL; in vec3 vP; out vec4 o; uniform vec3 uSun; uniform vec3 uEye; uniform vec3 uAirCool; uniform float uFade;
void main(){ vec3 n = normalize(vN), v = normalize(uEye - vP); if (dot(n, v) < 0.) n = -n;
  float d = max(dot(n, uSun), 0.), back = max(dot(-n, uSun), 0.); bool sail = vC.r > .7;
  vec3 c = vC * (vec3(1., .95, .86) * (d * 2.3 + (sail ? back * 1.3 : 0.)) + uAirCool * .55 + .10);
  c += vec3(1., .88, .70) * pow(1. - max(dot(n, v), 0.), 3.) * .35; o = vec4(c * uFade, uFade); }`;

// The hole. Rock, then fire, then light, then rock again, then water.
export const TUNNEL_FS = `
in vec2 vUv; out vec4 o;
${COMMON}
uniform float uAspect; uniform float uTravel; uniform float uDepth; uniform float uTime; uniform float uSpin; uniform float uSpeed; uniform float uBlue; uniform float uPower;
void main() {
  vec2 q = (vUv * 2. - 1.) * vec2(uAspect, 1.);
  q += .05 * vec2(sin(uTravel * .7), cos(uTravel * .53));
  float c = cos(uSpin), s = sin(uSpin); q = mat2(c, -s, s, c) * q;
  float a = atan(q.y, q.x), r = length(q);
  float wob = .10 * sin(a * 3. + uTravel * .4) + .07 * sin(a * 5. - uTravel * .7);
  float z = .62 / max(r * (1. + wob), .015), along_ = z + uTravel;
  float blur = clamp(uSpeed, 0., 1.);
  vec3 p = vec3(cos(a) * 2.6, sin(a) * 2.6, along_ * mix(1.6, .55, blur));
  float rock = fbm3(p), fine = fbm3(p * vec3(3.4, 3.4, 2.2) + 5.), ridge = 1. - abs(2. * fbm3(p * 1.4 + 11.) - 1.);
  float strata = .5 + .5 * sin(along_ * 5. + rock * 7.);
  // the light at the end, and how hot it is down here
  float heat = smoothstep(.10, .34, uDepth) * (1. - smoothstep(.66, .90, uDepth)), core = smoothstep(.36, .5, uDepth) * (1. - smoothstep(.5, .64, uDepth));
  float lit = exp(-z * mix(.30, .16, heat));
  vec3 crust = mix(vec3(.034, .030, .028), vec3(.36, .30, .235), rock * .7 + strata * .25) * (.35 + 1.5 * fine);
  crust *= .35 + 1.2 * smoothstep(.35, .75, ridge * .6 + fine * .5);
  float crack = smoothstep(.80, .97, ridge + .10 * fine), flow = smoothstep(.44, .70, rock + .12 * sin(uTime * 2.) + .10 * (fine - .5));
  vec3 fire = mix(vec3(.060, .034, .020), vec3(1., .60, .16), flow * flow) * (.5 + 2.6 * flow) + vec3(1., .84, .54) * crack * 2.6;
  vec3 white = vec3(1., .80, .44) * (.35 + 2.1 * flow + crack);
  vec3 col = mix(crust, crust * .25 + fire, heat); col = mix(col, white, core * .8);
  vec3 sea = mix(vec3(.004, .035, .075), vec3(.05, .32, .50), rock) * (.5 + fine) + vec3(.40, .78, .95) * pow(max(0., .5 + .5 * sin(a * 9. + fine * 6. + uTime * 2.)), 6.) * .20;
  col = mix(col, sea, uBlue);
  col *= mix(.62, .30 - .12 * core, heat) * lit; col = mix(col, col * col * 1.6, .35);
  vec3 endc = mix(mix(vec3(.95, .62, .32), vec3(1., .90, .68), core), vec3(.50, .86, 1.), uBlue);
  col += endc * (exp(-r * mix(9., 3.8, max(core * .7, uBlue * uPower))) * mix(.5, 1.7, max(core * .7, uBlue * uPower)));
  // sparks and grit rushing past
  for (int i = 0; i < 3; i++) { float fi = float(i); float seg = 40. + fi * 34.; float id = floor((a / (2. * PI) + .5) * seg); float h = hash(vec2(id, fi + 3.));
    float zz = fract(h * 7. - uTravel * (.10 + .05 * h) - fi * .3); float rr = .06 / (zz + .03); float w = abs(fract((a / (2. * PI) + .5) * seg) - .5);
    float len_ = mix(.03, .35, blur) * rr; col += mix(vec3(1., .76, .46), vec3(.7, .92, 1.), uBlue) * step(.62, h) * smoothstep(.5, .1, w) * smoothstep(len_, 0., abs(r - rr)) * smoothstep(.02, .3, r) * .9; }
  o = vec4(col, 1);
}`;

// Under the surface, rushing up into daylight.
export const DEEP_FS = `
in vec2 vUv; out vec4 o;
${COMMON}
uniform float uAspect; uniform float uTime; uniform float uRise; uniform float uFoam;
float caust(vec2 p, float t){ float v = 0., a = 1.; for (int i = 0; i < 4; i++) { p += vec2(sin(p.y * 1.7 + t), cos(p.x * 1.5 - t * .8)) * .55; v += a * pow(1. - abs(sin(p.x + sin(p.y * .9))), 6.); p = p * 1.65 + 3.1; a *= .55; } return v; }
void main(){
  vec2 q = (vUv * 2. - 1.) * vec2(uAspect, 1.); float r = length(q);
  float win = mix(.16, 2.6, uRise * uRise);
  float e = r + .04 * noise(q * 8. + uTime * 3.) ;
  vec3 deep = mix(vec3(.004, .035, .080), vec3(.02, .20, .34), uRise);
  float ray = pow(noise(vec2(atan(q.y, q.x) * 6., uTime * .7)), 2.) * exp(-r * 1.4);
  vec3 c = deep + vec3(.28, .66, .85) * ray * (.35 + 1.1 * uRise);
  float w = smoothstep(win, win * .72, e);
  c = mix(c, vec3(.50, .84, .98) * (.55 + 1.5 * caust(q * (3.4 - 2. * uRise), uTime * 2.2)) + vec3(1., .94, .82) * exp(-r * r / (win * win) * 6.) * 1.6, w * .9);
  c += vec3(.6, 1., .95) * smoothstep(win * .10, 0., abs(e - win * .84)) * .6;
  for (int k = 0; k < 3; k++) { float s = 5. + float(k) * 5.; vec2 g = q * s; float t = uTime * (2.6 + float(k)); float ring = length(g); vec2 dir = g / max(ring, 1e-3); vec2 u = vec2(atan(dir.y, dir.x) * s * .9, log(max(ring, .02)) * 5. + t); vec2 id = floor(u), f = fract(u) - .5; float h = hash(id + float(k) * 17.);
    if (h > .72) { float d = length(f - (vec2(hash(id + 2.), hash(id + 5.)) - .5) * .5), rr = .10 + .16 * hash(id + 8.); c += vec3(.75, 1., .96) * (smoothstep(.06, 0., abs(d - rr)) * .5 + smoothstep(.05, 0., length(f + .06 * vec2(1., -1.)) ) * .3) * smoothstep(.05, .5, r); } }
  float foam = smoothstep(1. - uFoam * 1.25, 1.2 - uFoam * 1.1, fbm3(vec3(q * 3.2, uTime * 3.)) * .75 + .5 * noise(q * 22. + uTime * 9.) * .6);
  c = mix(c, vec3(1., .97, .92) * 1.7, foam * step(.001, uFoam));
  o = vec4(c, 1);
}`;

// Finishing: glow, filmic tone, a little grain.
export const DOWN_FS = `
in vec2 vUv; out vec4 o; uniform sampler2D uTex; uniform vec2 uTexel; uniform float uCut;
void main(){ vec3 s = texture(uTex, vUv).rgb * 4.; s += texture(uTex, vUv + uTexel).rgb + texture(uTex, vUv - uTexel).rgb + texture(uTex, vUv + uTexel * vec2(1, -1)).rgb + texture(uTex, vUv - uTexel * vec2(1, -1)).rgb; s /= 8.;
  if (uCut > 0.) { s = min(s, vec3(24.)); float l = max(s.r, max(s.g, s.b)); s *= max(l - uCut, 0.) / max(l, 1e-4); } o = vec4(s, 1); }`;
export const UP_FS = `
in vec2 vUv; out vec4 o; uniform sampler2D uTex; uniform vec2 uTexel; uniform float uGain;
void main(){ vec2 h = uTexel; vec3 s = texture(uTex, vUv + vec2(-h.x * 2., 0)).rgb + texture(uTex, vUv + vec2(h.x * 2., 0)).rgb + texture(uTex, vUv + vec2(0, h.y * 2.)).rgb + texture(uTex, vUv - vec2(0, h.y * 2.)).rgb;
  s += 2. * (texture(uTex, vUv + h).rgb + texture(uTex, vUv - h).rgb + texture(uTex, vUv + h * vec2(1, -1)).rgb + texture(uTex, vUv - h * vec2(1, -1)).rgb); o = vec4(s / 12. * uGain, 1); }`;
export const FINISH_FS = `
in vec2 vUv; out vec4 o;
${COMMON}
uniform sampler2D uTex; uniform sampler2D uBloom; uniform float uBloomAmt; uniform float uExposure; uniform float uSeed; uniform vec4 uFlash; uniform float uVignette; uniform float uSplit; uniform vec2 uRes; uniform float uZoomBlur; uniform float uBlack;
vec3 aces(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
void main(){
  vec2 c = vUv - .5; vec3 s;
  if (uZoomBlur > 0.) { s = vec3(0); float j = hash(vUv * uRes + uSeed); for (int i = 0; i < 10; i++) { float k = 1. - uZoomBlur * (float(i) + j) / 10.; s += texture(uTex, .5 + c * k).rgb; } s /= 10.; }
  else { vec2 d = c * dot(c, c) * uSplit; s = vec3(texture(uTex, vUv + d).r, texture(uTex, vUv).g, texture(uTex, vUv - d).b); }
  s += texture(uBloom, vUv).rgb * uBloomAmt;
  s *= uExposure * (1. - uVignette * smoothstep(.12, .62, dot(c * vec2(.95, .72), c * vec2(.95, .72)) * 2.2));
  s = aces(s); s = pow(s, vec3(1. / 2.2));
  s = mix(s, uFlash.rgb, uFlash.a);
  s += (hash(vUv * uRes + uSeed) + hash(vUv * uRes + uSeed + 17.) - 1.) * .020;
  o = vec4(s * (1. - uBlack), 1);
}`;
