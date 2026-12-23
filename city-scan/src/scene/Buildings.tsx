import { useMemo } from "react";
import { AdditiveBlending, ShaderMaterial } from "three";
import { COMMON, RISE } from "./glsl";
import { U } from "./uniforms";
import type { City } from "./useCity";

const solidVertex = /* glsl */ `
${COMMON}
${RISE}
attribute vec4 aA; attribute vec4 aB; attribute vec3 aC;
varying vec3 vW; varying vec3 vN; varying vec4 vA; varying vec4 vB; varying float vY; varying float vHero;
void main(){
  vec3 p = position;
  vY = p.y;
  p.y -= riseSink(aC.xy, aB.z, aB.x);
  vW = p; vN = normal; vA = aA; vB = aB; vHero = aC.z;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`;

const solidFragment = /* glsl */ `
${COMMON}
varying vec3 vW; varying vec3 vN; varying vec4 vA; varying vec4 vB; varying float vY; varying float vHero;

// Exact box filter of a repeating pulse: windows shrink to an average instead of flickering.
float integ(float x, float lo, float hi){ return floor(x) * (hi - lo) + clamp(fract(x) - lo, 0., hi - lo); }
float pulse(float x, float lo, float hi, float w){ return (integ(x + w * .5, lo, hi) - integ(x - w * .5, lo, hi)) / w; }

// Light of one window, or of a block of 2^l windows when they are smaller than a pixel.
vec4 cellLight(vec2 cell, vec2 l, float seed, float p, float office){
  vec2 s = exp2(l), c = floor(cell / s);
  float r = h31(vec3(c + l * 17.3, seed * 911.));
  float fl = h31(vec3(floor(cell.y / s.y), l.y * 5.1, seed * 377.));
  float group = vnoise(vec2(cell.x * .23 + seed * 80., cell.y * .31));
  float pf = p * mix(.55, 1.5, group);
  pf = mix(pf, fl < .22 ? .03 : fl > .8 ? .93 : pf, office);
  float many = min(1., (l.x + l.y) * .5);
  float lit = mix(step(r, pf), clamp(pf + (r - .5) * pf * 1.5, 0., 1.), many);
  float tone = fract(r * 57.31 + fl * office);
  vec3 warm = vec3(1., .50, .18), soft = vec3(1., .72, .40), cool = vec3(.74, .86, 1.);
  vec3 c3 = tone < .56 ? warm : tone < .91 ? soft : cool;
  c3 = mix(c3, mix(warm, soft, .55), many * .7);
  float amp = mix(.35 + 1.25 * pow(fract(r * 91.7), 2.), .72, many);
  return vec4(c3 * amp, lit);
}

void main(){
  if (vW.y < -.01) discard;
  float kind = floor(vB.y + .5), seed = vB.x, top = vB.z, detail = vB.w;
  vec3 V = normalize(cameraPosition - vW), N = normalize(vN);
  float dist = length(cameraPosition - vW);
  float y = vY;

  // Light: city glow from below, faint cloud light from above, one softer side.
  vec3 key = normalize(vec3(-.55, .45, .7));
  float side = max(dot(N, key), 0.);
  vec3 street = vec3(1., .52, .22) * (.34 * exp(-y / 16.) + .040 * exp(-y / 75.));
  vec3 cloud = vec3(.024, .033, .056) * (.55 + .45 * N.y) + vec3(.050, .058, .082) * side;

  vec3 col;
  if (kind == 1.) {
    // Roofs: wet tar with parapet shade and puddles that pick up the sky
    float n = fbm(vW.xz * .22 + seed * 40.);
    vec3 alb = mix(vec3(.30, .31, .34), vec3(.52, .50, .47), step(.72, h11(seed * 53.7))) * (.55 + .7 * n);
    col = alb * (cloud * 1.15 + vec3(.012, .009, .008));
    float wet = smoothstep(.45, .62, fbm(vW.xz * .09 + seed * 9.));
    float fr = pow(1. - max(dot(V, N), 0.), 4.);
    col += skyColor(reflect(-V, N)) * (.05 + .85 * fr) * mix(.35, 1., wet) * .8;
  } else if (kind == 3.) {
    float slat = .75 + .25 * sin(atan(N.z, N.x) * 60.);
    col = vec3(.36, .24, .16) * slat * (cloud * 1.3 + street);
  } else if (kind == 2.) {
    vec3 alb = vHero > .5 ? vec3(.62, .62, .64) : vec3(.34, .37, .38);
    col = alb * (cloud * 1.6 + street);
    if (vHero > .5) {
      float k = clamp((y - 330.) / 113., 0., 1.);
      col += vec3(1., .86, .66) * mix(.75, .22, smoothstep(0., .55, k)) * (.65 + .35 * side * 2.);
      col += vec3(1., .10, .05) * 2.2 * smoothstep(.93, .97, k);
    }
  } else {
    bool hero = kind == 4.;
    float tall = smoothstep(60., 150., top);
    float glass = hero ? 0. : step(mix(.86, .42, tall), h11(seed * 37.1));
    float office = hero ? .6 : max(glass, step(.45, h11(seed * 13.7)) * (.35 + .65 * tall));
    float floorH = hero ? 3.72 : mix(3.3, 3.95, office);
    float colW = hero ? 2.9 : mix(mix(2.5, 3.4, h11(seed * 71.)), 1.65, glass);
    float cols = max(1., floor(vA.y / colW));
    vec2 g = vec2(vA.x / vA.y * cols, y / floorH);
    vec2 fw = max(fwidth(g), vec2(1e-3));

    float pal = h11(seed * 19.3);
    vec3 alb = pal < .30 ? vec3(.40, .235, .175) : pal < .5 ? vec3(.46, .37, .29) : pal < .8 ? vec3(.54, .49, .42) : vec3(.40, .40, .41);
    if (hero) alb = vec3(.60, .56, .50);
    alb *= .84 + .32 * vnoise(vec2(vA.x * .35, y * .12) + seed * 50.);

    // Piers and floor bands
    float pier = 1. - pulse(g.x, .16, .84, min(fw.x, 1.));
    float band = 1. - pulse(g.y, .10, .90, min(fw.y, 1.));
    float cornice = smoothstep(1.6, .2, vA.w - y) + smoothstep(.35, .0, abs(vA.w - y - 4.4)) * .5;
    vec3 light = cloud + street;
    col = alb * light * (.74 + .30 * pier * (hero ? 2.2 : 1.) - .16 * band + .5 * cornice);

    // Glass
    float fr = .05 + .95 * pow(1. - max(dot(V, N), 0.), 5.);
    vec3 R = reflect(-V, N);
    vec3 env = skyColor(vec3(R.x, abs(R.y), R.z)) * (.7 + .6 * vnoise(vec2(vA.x * .05 + seed * 10., y * .03)));
    vec2 lo = mix(vec2(.25, .27), vec2(.05, .07), glass), hi = mix(vec2(.75, .80), vec2(.95, .93), glass);
    if (hero) { lo = vec2(.24, .16); hi = vec2(.76, .82); }
    float win = pulse(g.x, lo.x, hi.x, fw.x) * pulse(g.y, lo.y, hi.y, fw.y);
    col = mix(col, vec3(.004, .006, .010) + env * mix(.35, 1.15, glass) * fr + env * .10 * glass, win);

    // Who is still awake
    float p = hero ? .42 : mix(.07, .50, pow(h11(seed * 5.3), 1.4)) * mix(1., .9, tall);
    vec2 cell = floor(g);
    vec2 lod = max(vec2(0.), log2(fw * 1.6)), l0 = floor(lod), lf = lod - l0;
    float sid = floor(seed * 4096.) / 4096.;
    vec4 a = cellLight(cell, l0, sid, p, office);
    vec4 b = cellLight(cell, l0 + 1., sid, p, office);
    float lm = max(lf.x, lf.y);
    vec3 lit = mix(a.rgb * a.a, b.rgb * b.a, lm);
    float room = mix(.62 + .55 * smoothstep(.2, .85, fract(g.y)), 1., clamp(max(fw.x, fw.y) * 2., 0., 1.));
    // Never let one far-away window flash brighter than its neighbours
    col += lit * win * room * mix(1.6, 1.05, glass) * mix(.8, 1., detail);

    // Shop fronts
    if (y < 4.6 && detail > .5) {
      float bay = max(1., floor(vA.y / 6.5)); float bx = vA.x / vA.y * bay; float bw = max(fwidth(bx), 1e-3);
      float id = h31(vec3(floor(bx), seed * 700., 3.));
      float shop = pulse(bx, .06, .94, bw) * smoothstep(.35, .6, y) * smoothstep(3.7, 3.4, y);
      vec3 sc = id < .5 ? vec3(1., .72, .42) : id < .75 ? vec3(1., .88, .72) : id < .88 ? vec3(1., .42, .20) : vec3(.86, .92, 1.);
      col = mix(col, sc * (id > .28 ? 1.15 : .06) * (.7 + .5 * vnoise(vec2(vA.x * 2.2, y * 2.) + seed * 99.)), shop);
      float sign = pulse(bx, .1, .9, bw) * smoothstep(3.7, 3.8, y) * smoothstep(4.5, 4.4, y);
      col += sc * sign * (id > .4 ? .55 : .0);
    }

    // The crown of the landmark is floodlit from its setbacks
    if (hero) {
      float up = smoothstep(252., 262., y);
      float wash = up * (.62 * exp(-(y - vA.z) / 26.) + .13);
      col += vec3(1., .82, .58) * wash * (.45 + .75 * pier) * (.75 + .5 * side) * (1. - win * .65);
      col += vec3(1., .74, .45) * .05 * exp(-(y - vA.z) / 14.) * step(60., y);
    }
  }
  gl_FragColor = vec4(haze(col, vW, cameraPosition), 1.);
}`;

const edgeVertex = /* glsl */ `
${COMMON}
${RISE}
attribute vec4 aB; attribute vec3 aC;
varying vec3 vW; varying float vFade; varying float vSink;
void main(){
  vec3 p = position;
  vSink = riseSink(aC.xy, aB.z, aB.x);
  p.y -= vSink;
  vW = p; vFade = aB.y * mix(.55, 1., aB.w) * mix(.75, 1.25, aB.x);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`;

const edgeFragment = /* glsl */ `
${COMMON}
varying vec3 vW; varying float vFade; varying float vSink;
void main(){
  if (vW.y < 0.) discard;
  float d = length(cameraPosition - vW);
  // A line is always one pixel wide, so it has to dim as buildings shrink.
  float thin = clamp(520. / d, 0., 1.);
  float rising = smoothstep(.5, 12., vSink);
  vec3 c = mix(vec3(.62, .48, .36), vec3(1., .55, .24), smoothstep(90., 0., vW.y)) * .15 * thin * thin;
  c += vec3(1., .50, .20) * rising * .55 * max(thin, .3);
  float veil = 1. - length(haze(vec3(0.), vW, cameraPosition)) / .13;
  gl_FragColor = vec4(c * vFade * clamp(veil, 0., 1.), 1.);
}`;

export const Buildings: React.FC<{ city: City }> = ({ city }) => {
  const solid = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: U,
        vertexShader: solidVertex,
        fragmentShader: solidFragment,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
      }),
    [],
  );
  const edge = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: U,
        vertexShader: edgeVertex,
        fragmentShader: edgeFragment,
        blending: AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
    [],
  );
  return (
    <>
      <mesh geometry={city.solid} material={solid} frustumCulled={false} renderOrder={1} />
      <lineSegments geometry={city.edges} material={edge} frustumCulled={false} renderOrder={2} />
    </>
  );
};
