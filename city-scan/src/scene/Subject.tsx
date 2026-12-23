import { useMemo } from "react";
import {
  AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CapsuleGeometry, CylinderGeometry, Euler, Matrix4, NormalBlending, PlaneGeometry, Quaternion, ShaderMaterial, SphereGeometry, Vector3,
} from "three";
import { random } from "remotion";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { NORMAL, TARGET, TARGET_MATRIX, WINDOW } from "../film/target";
import { COMMON } from "./glsl";
import { U } from "./uniforms";

type V3 = [number, number, number];
const MODE = { MATTE: 0, GLOW: 1, MAP: 2, HEAD: 3 };

/** The room behind the last window. Units are meters, the window is at 0,0,0, inside is -z. */
const buildRoom = () => {
  const parts: BufferGeometry[] = [];
  const add = (g: BufferGeometry, at: V3, color: V3, mode = MODE.MATTE, rot: V3 = [0, 0, 0], scale: V3 = [1, 1, 1]) => {
    const geo = g.index ? g.toNonIndexed() : g;
    geo.applyMatrix4(new Matrix4().compose(new Vector3(...at), new Quaternion().setFromEuler(new Euler(...rot)), new Vector3(...scale)));
    const n = geo.getAttribute("position").count;
    const c = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) c.set([...color, mode], i * 4);
    geo.setAttribute("aCol", new BufferAttribute(c, 4));
    parts.push(geo);
  };
  const box = (w: number, h: number, d: number) => new BoxGeometry(w, h, d);
  const limb = (a: V3, b: V3, r: number, color: V3) => {
    const A = new Vector3(...a);
    const B = new Vector3(...b);
    const dir = B.clone().sub(A);
    const g = new CapsuleGeometry(r, dir.length(), 6, 14);
    g.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), dir.clone().normalize()));
    add(g, A.add(B).multiplyScalar(0.5).toArray() as V3, color);
  };

  const FLOOR = -1.42;
  // Shell
  add(new PlaneGeometry(5.6, 3.4), [0, 0.1, -4.1], [0.5, 0.4, 0.32]);
  add(new PlaneGeometry(4, 3.4), [-2.8, 0.1, -2.1], [0.42, 0.34, 0.28], MODE.MATTE, [0, Math.PI / 2, 0]);
  add(new PlaneGeometry(4, 3.4), [2.8, 0.1, -2.1], [0.42, 0.34, 0.28], MODE.MATTE, [0, -Math.PI / 2, 0]);
  add(new PlaneGeometry(5.6, 4), [0, FLOOR, -2.1], [0.2, 0.12, 0.07], MODE.MATTE, [-Math.PI / 2, 0, 0]);
  add(new PlaneGeometry(5.6, 4), [0, 1.62, -2.1], [0.5, 0.45, 0.4], MODE.MATTE, [Math.PI / 2, 0, 0]);
  // Street map of Midtown on the back wall
  add(new PlaneGeometry(1.7, 1.15), [0.42, 0.36, -4.06], [1, 1, 1], MODE.MAP);
  // Shelves with books and boxes
  for (let s = 0; s < 4; s++) {
    add(box(1.05, 0.035, 0.3), [-1.42, -0.85 + s * 0.52, -3.9], [0.25, 0.15, 0.08]);
    for (let b = 0; b < 13; b++) {
      const k = random(`book${s}-${b}`);
      const h = 0.2 + 0.16 * random(`tall${s}-${b}`);
      if (k < 0.16) continue;
      const tone: V3 = k < 0.35 ? [0.4, 0.11, 0.05] : k < 0.52 ? [0.13, 0.18, 0.24] : k < 0.74 ? [0.55, 0.46, 0.33] : k < 0.88 ? [0.3, 0.2, 0.12] : [0.12, 0.17, 0.12];
      add(box(0.035 + 0.03 * random(`wide${s}-${b}`), h, 0.2), [-1.86 + b * 0.072, -0.83 + s * 0.52 + h / 2, -3.88], tone);
    }
  }
  // Window opening: stone sides, a sill that catches the light, and a metal frame
  const W = WINDOW.width / 2;
  const HH = WINDOW.height / 2;
  const stone: V3 = [0.46, 0.42, 0.37];
  const metal: V3 = [0.035, 0.036, 0.04];
  for (const s of [-1, 1]) {
    add(box(0.02, HH * 2, 0.36), [s * (W + 0.005), 0, -0.17], stone);
    add(box(0.055, HH * 2, 0.05), [s * (W - 0.03), 0, -0.2], metal);
    add(box(W * 2, 0.055, 0.05), [0, s * (HH - 0.03), -0.2], metal);
  }
  add(box(W * 2, 0.02, 0.36), [0, HH + 0.005, -0.17], stone);
  add(box(W * 2 + 0.24, 0.09, 0.5), [0, -HH - 0.045, -0.07], stone);
  add(box(W * 2, 0.045, 0.06), [0, 0.5, -0.2], metal);
  // Desk, chair
  const Z = -1.55;
  const wood: V3 = [0.4, 0.22, 0.1];
  add(box(1.35, 0.045, 0.72), [0.62, -0.68, Z], wood);
  for (const x of [0.02, 1.22]) for (const z of [-0.3, 0.3]) add(box(0.045, 0.72, 0.045), [x, -1.05, Z + z], wood);
  add(box(0.46, 0.05, 0.46), [-0.42, -0.98, Z], [0.07, 0.06, 0.06]);
  add(box(0.05, 0.55, 0.42), [-0.68, -0.62, Z], [0.07, 0.06, 0.06], MODE.MATTE, [0, 0, 0.1]);
  add(new CylinderGeometry(0.03, 0.03, 0.42, 10), [-0.42, -1.2, Z], [0.05, 0.05, 0.05]);
  // Laptop, seen from the side
  add(box(0.34, 0.018, 0.25), [0.36, -0.648, Z], [0.22, 0.22, 0.24]);
  add(box(0.012, 0.23, 0.33), [0.585, -0.535, Z], [0.2, 0.2, 0.22], MODE.MATTE, [0, 0, -0.26]);
  add(box(0.004, 0.2, 0.3), [0.575, -0.535, Z], [1.1, 1.25, 1.5], MODE.GLOW, [0, 0, -0.26]);
  // Lamp
  add(new CylinderGeometry(0.075, 0.085, 0.02, 20), [1.0, -0.645, Z - 0.05], [0.05, 0.05, 0.055]);
  limb([1.0, -0.64, Z - 0.05], [1.1, -0.28, Z - 0.05], 0.009, [0.05, 0.05, 0.055]);
  limb([1.1, -0.28, Z - 0.05], [0.86, -0.08, Z - 0.05], 0.009, [0.05, 0.05, 0.055]);
  add(new CylinderGeometry(0.035, 0.095, 0.12, 20, 1, true), [0.83, -0.1, Z - 0.05], [0.5, 0.13, 0.04], MODE.MATTE, [0, 0, -0.35]);
  add(new SphereGeometry(0.036, 14, 10), [0.815, -0.135, Z - 0.05], [9, 5.6, 2.7], MODE.GLOW);
  // Mug and papers
  add(new CylinderGeometry(0.036, 0.032, 0.085, 16), [0.16, -0.615, Z + 0.25], [0.6, 0.55, 0.5]);
  add(box(0.2, 0.012, 0.28), [1.02, -0.65, Z + 0.2], [0.62, 0.58, 0.5], MODE.MATTE, [0, 0.3, 0]);

  // The person, in profile, facing the screen
  const knit: V3 = [0.13, 0.17, 0.21];
  const denim: V3 = [0.06, 0.075, 0.11];
  const skin: V3 = [0.44, 0.27, 0.19];
  add(new CapsuleGeometry(0.155, 0.3, 10, 22), [-0.4, -0.6, Z], knit, MODE.MATTE, [0, 0, -0.2], [0.82, 1, 1.18]);
  add(new CapsuleGeometry(0.1, 0.22, 8, 18), [-0.325, -0.385, Z], knit, MODE.MATTE, [Math.PI / 2, 0, 0], [0.95, 1, 0.85]);
  add(new CylinderGeometry(0.046, 0.056, 0.13, 14), [-0.285, -0.27, Z], skin, MODE.MATTE, [0, 0, -0.32]);
  for (const s of [-1, 1]) {
    limb([-0.33, -0.4, Z + s * 0.19], [-0.17, -0.655, Z + s * 0.225], 0.05, knit);
    limb([-0.17, -0.655, Z + s * 0.225], [0.15, -0.63, Z + s * 0.1], 0.04, knit);
    limb([0.17, -0.628, Z + s * 0.095], [0.27, -0.625, Z + s * 0.07], 0.029, skin);
    limb([-0.4, -0.9, Z + s * 0.1], [0.04, -0.885, Z + s * 0.13], 0.075, denim);
    limb([0.04, -0.885, Z + s * 0.13], [-0.02, -1.34, Z + s * 0.13], 0.052, denim);
    add(box(0.25, 0.08, 0.1), [0.04, FLOOR + 0.05, Z + s * 0.13], [0.5, 0.48, 0.44]);
  }
  // Head: everything marked HEAD turns together at the end
  const H: V3 = [-0.246, -0.15, Z];
  const head = (g: BufferGeometry, off: V3, color: V3, rot: V3 = [0, 0, 0], scale: V3 = [1, 1, 1]) => add(g, [H[0] + off[0], H[1] + off[1], H[2] + off[2]], color, MODE.HEAD, rot, scale);
  head(new SphereGeometry(0.1, 28, 22), [0, 0.012, 0], skin, [0, 0, -0.1], [1.0, 1.16, 0.84]);
  head(new SphereGeometry(0.066, 20, 16), [0.034, -0.07, 0], skin, [0, 0, -0.35], [1.02, 0.78, 0.9]);
  head(new SphereGeometry(0.02, 12, 10), [0.103, -0.008, 0], skin, [0, 0, 0.35], [0.9, 1.5, 0.72]);
  head(new SphereGeometry(0.108, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.52), [-0.006, 0.026, 0], [0.62, 0.17, 0.05], [0, 0, 0.16], [1.06, 1.12, 0.92]);
  head(new CylinderGeometry(0.108, 0.109, 0.044, 28), [-0.004, 0.033, 0], [0.5, 0.13, 0.04], [0, 0, 0.16], [1.06, 1, 0.92]);
  head(new SphereGeometry(0.024, 12, 10), [-0.026, 0.158, 0], [0.62, 0.17, 0.05]);
  for (const s of [-1, 1]) {
    head(new SphereGeometry(0.0125, 12, 10), [0.0845, 0.013, s * 0.034], [0.02, 0.014, 0.012], [0, s * 0.35, 0], [0.55, 0.8, 1.15]);
    head(new CapsuleGeometry(0.0042, 0.02, 4, 8), [0.093, 0.036, s * 0.035], [0.1, 0.055, 0.035], [Math.PI / 2, 0, 0]);
  }
  head(new CapsuleGeometry(0.0042, 0.02, 4, 8), [0.0885, -0.057, 0], [0.3, 0.13, 0.1], [Math.PI / 2, 0, 0]);
  for (const s of [-1, 1]) head(new SphereGeometry(0.022, 12, 10), [-0.012, -0.012, s * 0.084], skin, [0, 0, 0], [0.7, 1.25, 0.45]);
  head(new SphereGeometry(0.085, 18, 14), [-0.05, -0.035, 0], [0.05, 0.03, 0.022], [0, 0, 0], [0.8, 0.85, 0.96]);

  const merged = mergeGeometries(parts.map((g) => (g.deleteAttribute("uv"), g)));
  merged.applyMatrix4(TARGET_MATRIX);
  return merged;
};

const local = /* glsl */ `
uniform vec3 uTarget; uniform vec3 uTargetN; uniform vec3 uTargetX;
vec3 toLocal(vec3 w){ vec3 q = w - uTarget; return vec3(dot(q, uTargetX), q.y, dot(q, uTargetN)); }
vec3 toWorld(vec3 l){ return uTarget + uTargetX * l.x + vec3(0., l.y, 0.) + uTargetN * l.z; }
`;
const roomVertex = /* glsl */ `
${COMMON}
${local}
attribute vec4 aCol;
varying vec3 vL; varying vec3 vN; varying vec4 vC;
void main(){
  vec3 l = toLocal(position);
  vec3 n = vec3(dot(normal, uTargetX), normal.y, dot(normal, uTargetN));
  float typing = sin(uTime * 23.) * sin(uTime * 7.3);
  if (aCol.w > 2.5) {
    // They notice us
    float a = .95 * smoothstep(19.15, 19.75, uTime); vec2 piv = vec2(-.262, -1.55);
    mat2 r = mat2(cos(a), sin(a), -sin(a), cos(a));
    l.xz = r * (l.xz - piv) + piv; n.xz = r * n.xz;
    l.y += .003 * sin(uTime * 2.1);
  } else if (l.x > .13 && l.x < .32 && l.y > -.67 && l.y < -.58 && l.z > -1.72 && l.z < -1.38) {
    l.y += .006 * typing * step(uTime, 19.2) * sign(l.z + 1.55);
  }
  vL = l; vN = n; vC = aCol;
  gl_Position = projectionMatrix * viewMatrix * vec4(toWorld(l), 1.);
}`;
const roomFragment = /* glsl */ `
${COMMON}
varying vec3 vL; varying vec3 vN; varying vec4 vC;
void main(){
  vec3 alb = vC.rgb, col;
  vec3 N = normalize(vN) * (gl_FrontFacing ? 1. : -1.);
  if (vC.w > .5 && vC.w < 1.5) col = alb;
  else {
    if (vC.w > 1.5 && vC.w < 2.5) {
      vec2 p = (vL.xy - vec2(.42, .36)); p = mat2(.875, .485, -.485, .875) * p;
      float ave = smoothstep(.007, .004, abs(fract(p.x * 7.5) - .5) / 7.5), str = smoothstep(.004, .002, abs(fract(p.y * 24.) - .5) / 24.);
      float bway = smoothstep(.008, .005, abs(p.x + .42 * p.y + .05));
      vec3 land = vec3(.52, .44, .32) * (.85 + .3 * h21(floor(vec2(p.x * 7.5 - .5, p.y * 24. - .5))));
      alb = mix(land, vec3(.86, .76, .58), max(max(ave, str * .7), bway));
      alb = mix(alb, vec3(.20, .27, .30), smoothstep(.0, .01, abs(p.x + .06 * sin(p.y * 6.)) - .50));
      float pin = smoothstep(.026, .018, length(vL.xy - vec2(.34, .47)));
      alb = mix(alb, vec3(1.4, .18, .04), pin);
      vec2 e = abs(vL.xy - vec2(.42, .36)); if (e.x > .83 || e.y > .555) alb = vec3(.06, .04, .03);
    }
    // Desk lamp, bounce from the desk, and the screen
    vec3 a = vec3(.80, -.17, -1.60) - vL; float da = dot(a, a);
    vec3 b = vec3(.52, -.52, -1.55) - vL; float db = dot(b, b);
    float wrap = .10;
    float la = max((dot(N, normalize(a)) + wrap) / (1. + wrap), 0.) / (.12 + da);
    float lb = max((dot(N, normalize(b)) + wrap) / (1. + wrap), 0.) / (.10 + db);
    vec3 warm = vec3(1., .60, .30), cool = vec3(.62, .78, 1.);
    col = alb * (warm * la * 1.0 + cool * lb * .30 * smoothstep(.55, .3, vL.x) + warm * vec3(1., .85, .75) * .042);
    col *= mix(1., .55, smoothstep(-2.6, -4.2, vL.z)) * 1.25;
  }
  gl_FragColor = vec4(col, 1.);
}`;

const paneVertex = /* glsl */ `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
/** Rain on the glass: standing drops, and a few that run. */
const paneFragment = /* glsl */ `
${COMMON}
varying vec2 vP;
vec2 drops(vec2 p, float s, float seed, float amount){
  vec2 g = p * s, c = floor(g), f = fract(g) - .5; float r = h31(vec3(c, seed)), k = h31(vec3(c, seed + 9.));
  vec2 o = (vec2(h31(vec3(c, seed + 3.)), h31(vec3(c, seed + 5.))) - .5) * .7;
  float rad = .04 + .15 * r * r; vec2 q = (f - o) * vec2(1., .78 + .2 * k); float here = step(1. - amount, k), d = length(q);
  return vec2(smoothstep(rad, rad * .75, d), (smoothstep(rad, rad * .5, d) * smoothstep(.1, -.9, q.y / rad))) * here;
}
void main(){
  float patchy = smoothstep(.25, .75, fbm(vP * 1.7 + 4.));
  vec2 a = drops(vP + .3 * vnoise(vP * 3.), 15., 1., .20 + .40 * patchy), b = drops(vP + 3.1, 41., 2., .12 + .38 * patchy);
  float lane = floor(vP.x * 7.), r = h11(lane + 4.);
  float head = 1.3 - fract(uTime * (.05 + .16 * r) + r * 7.) * 2.8;
  float x = fract(vP.x * 7. + .09 * sin(vP.y * 11. + r * 30.)) - .5;
  float width = mix(.012, .035, smoothstep(head + .10, head, vP.y));
  float run = smoothstep(width, width * .4, abs(x)) * smoothstep(head - .012, head, vP.y) * smoothstep(head + .9, head, vP.y) * step(.5, r);
  float body = clamp(a.x + b.x * .8 + run * .7, 0., 1.);
  // A drop shows the world upside down: dark sky below, a rim of lamp light above
  vec3 c = vec3(.055, .035, .024) + vec3(1., .66, .38) * (a.y * .30 + b.y * .20 + run * .10);
  gl_FragColor = vec4(c, max(body * .42, .05));
}`;

/** One warm pixel must survive from a kilometre away. */
const glowVertex = /* glsl */ `
${COMMON}
varying float vA;
void main(){
  vec4 mv = viewMatrix * vec4(position, 1.); float d = -mv.z;
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(13. * projectionMatrix[1][1] * uResolution.y * .5 / d, uResolution.y * .022, uResolution.y * .3);
  vA = smoothstep(17., 17.35, uTime) * smoothstep(14., 90., d);
}`;
const glowFragment = /* glsl */ `
precision highp float; varying float vA;
void main(){
  float r = length(gl_PointCoord - .5) * 2.;
  gl_FragColor = vec4(vec3(1., .56, .24) * (exp(-r * r * 9.) * .42 + exp(-r * r * 160.) * 2.6) * vA * smoothstep(1., .8, r), 1.);
}`;

export const Subject: React.FC = () => {
  const s = useMemo(() => {
    const glow = new BufferGeometry();
    glow.setAttribute("position", new BufferAttribute(new Float32Array(TARGET.clone().addScaledVector(NORMAL, 0.7).toArray()), 3));
    return {
      room: buildRoom(),
      roomMat: new ShaderMaterial({ uniforms: U, vertexShader: roomVertex, fragmentShader: roomFragment, side: 2 }),
      pane: new PlaneGeometry(WINDOW.width, WINDOW.height).translate(0, 0, -0.16),
      paneMat: new ShaderMaterial({ uniforms: U, vertexShader: paneVertex, fragmentShader: paneFragment, transparent: true, depthWrite: false, blending: NormalBlending }),
      glow,
      glowMat: new ShaderMaterial({ uniforms: U, vertexShader: glowVertex, fragmentShader: glowFragment, transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending }),
    };
  }, []);
  return (
    <>
      <mesh geometry={s.room} material={s.roomMat} renderOrder={1} />
      <mesh geometry={s.pane} material={s.paneMat} matrix={TARGET_MATRIX} matrixAutoUpdate={false} renderOrder={6} userData={{ skipReflection: true }} />
      <points geometry={s.glow} material={s.glowMat} frustumCulled={false} renderOrder={8} userData={{ skipReflection: true }} />
    </>
  );
};
