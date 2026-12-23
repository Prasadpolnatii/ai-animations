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
uniform float uMirror; uniform vec3 uTarget; uniform vec3 uTargetN; uniform vec3 uTargetX; uniform vec3 uTargetSize;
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
  float pf = p * mix(.45, 1.55, group);
  pf = mix(pf, fl < .34 ? .02 : fl > .86 ? .86 : pf, office);
  float many = min(1., (l.x + l.y) * .5);
  float lit = mix(step(r, pf), clamp(pf + (r - .5) * pf * 1.7, 0., 1.), many);
  float tone = fract(r * 57.31 + fl * office);
  vec3 warm = vec3(1., .55, .24), soft = vec3(1., .80, .56), cool = vec3(.74, .86, 1.);
  vec3 c3 = tone < .42 ? warm : tone < .82 ? soft : cool;
  c3 = mix(c3, mix(warm, soft, .6), many * .7);
  float amp = mix(.25 + 1.35 * pow(fract(r * 91.7), 2.4), .62, many);
  return vec4(c3 * amp, lit);
}

void main(){
  if (vW.y < -.01) discard;
  float kind = floor(vB.y + .5), seed = vB.x, top = vB.z, detail = vB.w;
  bool hero = kind == 4.;
  vec3 V = normalize(cameraPosition - vW), N = normalize(vN);
  float dist = length(cameraPosition - vW);
  float y = vY, rad = length(vW.xz);

  // A real hole in the wall for the last lit window, with a real room behind it
  float glowNear = 0.;
  if (vHero > .5) {
    vec3 q = vW - uTarget; vec3 l = vec3(dot(q, uTargetX), q.y, dot(q, uTargetN));
    if (l.z > -.35 && l.z < .6 && abs(l.x) < uTargetSize.x * .5 && abs(l.y) < uTargetSize.y * .5) discard;
    if (l.z <= -.35 && l.z > -5.2 && abs(l.x) < 3.2 && abs(l.y) < 2.2) discard;
    vec2 e = max(abs(l.xy) - uTargetSize.xy * .5, 0.);
    if (abs(l.z) < .6) glowNear = exp(-length(e) * 2.6);
  }

  // Light: city glow from below, faint cloud light from above, one softer side
  float on = vHero > .5 ? step(uHeroDark, y) : grid(vW.xz, (seed - .5) * 160.);
  vec3 keyDir = normalize(vec3(-.55, .45, .7));
  float side = max(dot(N, keyDir), 0.);
  vec3 street = on * vec3(1., .50, .24) * (.27 * exp(-y / 13.) + .036 * exp(-y / 80.));
  vec3 cloud = vec3(.020, .024, .040) * (.55 + .45 * N.y) + vec3(.030, .036, .060) * side;
  vec3 moon = vec3(.024, .038, .068) * (.30 + .70 * max(N.y, 0.)) + vec3(.040, .062, .108) * side;
  cloud = mix(cloud, moon, uMoon * (1. - on * .7));

  vec3 col;
  float lines = 0.; // floor and corner lines, reused by the wireframe and the scan
  if (kind == 1.) {
    // Roofs: wet tar with puddles that pick up the sky
    float n = fbm(vW.xz * .22 + seed * 40.);
    vec3 alb = mix(vec3(.30, .32, .37), vec3(.46, .46, .48), step(.75, h11(seed * 53.7))) * (.5 + .8 * n);
    col = alb * (cloud * 1.25 + vec3(.010, .006, .004) * on);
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
      col += on * vec3(1., .80, .56) * mix(.62, .18, smoothstep(0., .55, k)) * (.65 + .7 * side);
      col += on * vec3(1., .10, .05) * 2.4 * smoothstep(.93, .97, k);
    }
  } else {
    float tall = smoothstep(60., 150., top);
    float glass = hero ? 0. : step(mix(.86, .42, tall), h11(seed * 37.1));
    float office = hero ? .6 : max(glass, step(.45, h11(seed * 13.7)) * (.35 + .65 * tall));
    float floorH = hero ? 3.72 : mix(3.3, 3.95, office);
    float colW = hero ? 2.9 : mix(mix(2.5, 3.4, h11(seed * 71.)), 1.65, glass);
    float cols = max(1., floor(vA.y / colW));
    vec2 g = vec2(vA.x / vA.y * cols, y / floorH);
    vec2 fw = max(fwidth(g), vec2(1e-3));

    float pal = h11(seed * 19.3);
    vec3 alb = pal < .30 ? vec3(.36, .22, .18) : pal < .5 ? vec3(.40, .34, .29) : pal < .8 ? vec3(.44, .42, .40) : vec3(.36, .37, .40);
    if (hero) alb = vec3(.56, .53, .49);
    alb *= .84 + .32 * vnoise(vec2(vA.x * .35, y * .12) + seed * 50.);
    // Up close the wall is stone, not paint
    float close = smoothstep(60., 12., dist);
    if (close > 0.) {
      vec2 st = vec2(vA.x / 1.04 + .5 * mod(floor(y / .62), 2.), y / .62); vec2 sw = max(fwidth(st), vec2(1e-3));
      float joint = max(pulse(st.x, .0, .018, sw.x), pulse(st.y, .0, .03, sw.y));
      alb *= 1. - close * (.35 * joint + .30 * (vnoise(vec2(vA.x, y) * 7.) - .5) + .22 * smoothstep(.35, .8, fbm(vec2(vA.x * 1.3, y * .22))));
    }

    float pier = 1. - pulse(g.x, .16, .84, min(fw.x, 1.));
    float band = 1. - pulse(g.y, .10, .90, min(fw.y, 1.));
    float cornice = smoothstep(1.6, .2, vA.w - y) + smoothstep(.35, .0, abs(vA.w - y - 4.4)) * .5;
    col = alb * (cloud + street) * (.74 + .30 * pier * (hero ? 2.2 : 1.) - .16 * band + .5 * cornice);
    col += alb * vec3(1., .62, .30) * glowNear * .55 * uMoon;

    // Glass
    float fr = .05 + .95 * pow(1. - max(dot(V, N), 0.), 5.);
    vec3 R = reflect(-V, N);
    vec3 env = skyColor(vec3(R.x, abs(R.y), R.z)) * (.7 + .6 * vnoise(vec2(vA.x * .05 + seed * 10., y * .03)));
    vec2 lo = mix(vec2(.25, .27), vec2(.05, .07), glass), hi = mix(vec2(.75, .80), vec2(.95, .93), glass);
    if (hero) { lo = vec2(.24, .16); hi = vec2(.76, .82); }
    float win = pulse(g.x, lo.x, hi.x, fw.x) * pulse(g.y, lo.y, hi.y, fw.y);
    vec3 pane = vec3(.004, .005, .008) + env * mix(.45, 1.2, glass) * fr + env * .10 * glass + vec3(.010, .016, .028) * uMoon * (.4 + side);
    if (close > 0. && win > 0.) {
      // window frames and a shadow under the lintel
      vec2 f = (fract(g) - lo) / (hi - lo);
      float bar = max(max(smoothstep(.05, .03, min(f.x, 1. - f.x)), smoothstep(.035, .02, min(f.y, 1. - f.y))), smoothstep(.02, .012, abs(f.y - .52)));
      pane = mix(pane, alb * cloud * .5, bar * close);
      pane *= mix(1., smoothstep(1.02, .8, f.y), close * .6);
    }
    col = mix(col, pane, win);

    // Who is still awake
    float p = hero ? .40 : mix(.05, .42, pow(h11(seed * 5.3), 1.5)) * mix(1., .95, tall);
    vec2 cell = floor(g);
    vec2 lod = max(vec2(0.), log2(fw * 1.6)), l0 = floor(lod), lf = lod - l0;
    float sid = floor(seed * 4096.) / 4096.;
    vec4 a = cellLight(cell, l0, sid, p, office);
    vec4 b = cellLight(cell, l0 + 1., sid, p, office);
    float lm = max(lf.x, lf.y);
    vec3 lit = mix(a.rgb * a.a, b.rgb * b.a, lm);
    float blur = clamp(max(fw.x, fw.y) * 2., 0., 1.);
    // blinds, ceilings and furniture instead of flat yellow squares
    vec2 wf = (fract(g) - lo) / (hi - lo);
    float blind = step(wf.y, 1. - .7 * pow(h31(vec3(cell, sid * 71.)), 2.));
    float inside = (.35 + .8 * smoothstep(.1, .9, wf.y)) * mix(.35, 1., blind) * (.75 + .5 * vnoise(g * vec2(7., 9.) + cell * 3.));
    float room = mix(inside, .78, blur);
    float up = vHero > .5 ? on : grid(vW.xz, (h31(vec3(cell, sid * 33.)) - .5) * 230.);
    float tubes = smoothstep(.35, .5, abs(fract(wf.x * 3. + .5) - .5)) * smoothstep(.74, .80, wf.y) * smoothstep(.92, .86, wf.y);
    float back = .30 + .55 * smoothstep(.95, .2, wf.y) * vnoise(g * vec2(19., 13.) + seed * 9.) + 1.7 * tubes * blind;
    room = mix(room, back, smoothstep(70., 18., dist) * (1. - blur));
    col += lit * win * room * up * mix(1.7, 1.05, glass) * mix(.8, 1., detail);

    // Shop fronts
    if (y < 4.6 && detail > .5) {
      float bay = max(1., floor(vA.y / 6.5)); float bx = vA.x / vA.y * bay; float bw = max(fwidth(bx), 1e-3);
      float id = h31(vec3(floor(bx), seed * 700., 3.));
      float shop = pulse(bx, .05, .95, bw) * smoothstep(.30, .45, y) * smoothstep(3.72, 3.6, y);
      vec3 sc = id < .45 ? vec3(1., .66, .34) : id < .72 ? vec3(1., .86, .68) : id < .84 ? vec3(1., .40, .20) : vec3(.88, .93, 1.);
      float fx = fract(bx);
      float shelf = .55 + .45 * step(.3, fract(y * 1.25)) * (.4 + .9 * h31(vec3(floor(fx * 22.), floor(y * 1.25), id * 99.)));
      float mull = 1. - max(pulse(fx * 3., .0, .035, bw * 3.), smoothstep(.06, .03, abs(y - 2.75)));
      float open = step(.22, id);
      vec3 inner = sc * mix(.03, .80, open) * shelf * (.55 + .6 * smoothstep(.3, 3.4, y)) * mull;
      // roller shutters on the closed ones
      inner = mix(inner, vec3(.05, .05, .055) * (.6 + .4 * sin(y * 42.) * clamp(1.4 - fwidth(y) * 22., 0., 1.)) * (street * 9. + .3), 1. - open);
      col = mix(col, inner * mix(.04, 1., on), shop);
    }

    // The crown of the landmark is floodlit from its setbacks
    if (hero) {
      float upper = smoothstep(252., 262., y);
      float wash = upper * (.42 * exp(-(y - vA.z) / 26.) + .07) * on;
      col += vec3(1., .74, .46) * wash * (.45 + .75 * pier) * (.75 + .5 * side) * (1. - win * .65);
      col += vec3(1., .66, .38) * .05 * exp(-(y - vA.z) / 14.) * step(60., y) * on;
    }
    vec2 lw = min(fw * 1.0, vec2(1.));
    lines = max(pulse(g.y, .0, .07, lw.y), pulse(g.x * .5, .0, .035, lw.x));
    float eu = min(vA.x, vA.y - vA.x) / max(fwidth(vA.x), 1e-3), ev = (vA.w - y) / max(fwidth(y), 1e-3);
    lines = max(lines * .55, max(smoothstep(2., .6, eu), smoothstep(2., .6, ev)));
  }

  // The ring builds a glowing wireframe first. Solid matter follows behind it.
  float behind = uReveal - rad;
  float wire = 1. - smoothstep(170., 620., behind);
  if (wire > 0.) {
    vec3 w = EMBER * (.045 + .05 * max(N.y, 0.) + .05 * side) + vec3(1., .47, .19) * lines * .75;
    if (kind == 1.) w += EMBER * .05;
    w += EMBER * 1.5 * sweep(behind, 10., 50.);
    col = mix(col, w, wire);
  }
  // Radar: the front floods the walls, then edges keep glowing for a moment
  if (uScanA > 0.) {
    float d = uScan - rad;
    float front = sweep(d, 9., 38.), wake = d > 0. ? exp(-d / 330.) : 0.;
    float climb = smoothstep(30., 0., y - d * .9) * step(0., d);
    col *= 1. - .35 * wake * uScanA;
    col += CYAN * uScanA * (front * (.55 + .9 * side) + wake * climb * lines * .55 + wake * .014);
  }
  if (uMirror > .5 && vHero < .5) col = min(col, vec3(2.));
  gl_FragColor = vec4(haze(col, vW, cameraPosition), 1.);
}`;

const edgeVertex = /* glsl */ `
${COMMON}
${RISE}
attribute vec4 aB; attribute vec3 aC;
varying vec3 vW; varying float vFade; varying float vSeed;
void main(){
  vec3 p = position;
  p.y -= riseSink(aC.xy, aB.z, aB.x);
  vW = p; vFade = aB.y * mix(.55, 1., aB.w) * mix(.75, 1.25, aB.x); vSeed = aB.x;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`;

const edgeFragment = /* glsl */ `
${COMMON}
varying vec3 vW; varying float vFade; varying float vSeed;
void main(){
  if (vW.y < 0.) discard;
  float d = length(cameraPosition - vW), rad = length(vW.xz);
  // A line is always one pixel wide, so it has to dim as buildings shrink
  float thin = clamp(520. / d, 0., 1.);
  float on = grid(vW.xz, (vSeed - .5) * 160.);
  vec3 c = mix(vec3(.50, .40, .36), vec3(1., .46, .17), smoothstep(120., 0., vW.y)) * .13 * thin * mix(.15, 1., on);
  c += vec3(.30, .44, .70) * .075 * thin * uMoon * (1. - on);
  float behind = uReveal - rad;
  c += vec3(1., .47, .18) * (1. - smoothstep(170., 700., behind)) * .75 * max(thin, .45);
  float s = uScan - rad;
  c += CYAN * uScanA * (sweep(s, 9., 45.) * 1.0 + (s > 0. ? exp(-s / 380.) : 0.) * .34) * max(thin, .4);
  float veil = exp(-d * .00042);
  gl_FragColor = vec4(c * vFade * veil, 1.);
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
      {city.solid.map((g, i) => (
        <mesh key={i} geometry={g} material={solid} renderOrder={1} />
      ))}
      {city.edges.map((g, i) => (
        <lineSegments key={i} geometry={g} material={edge} renderOrder={2} userData={{ skipReflection: true }} />
      ))}
    </>
  );
};
