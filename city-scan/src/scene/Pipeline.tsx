import { useEffect, useLayoutEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useCurrentFrame } from "remotion";
import {
  AddEquation, CustomBlending, DepthTexture, FloatType, HalfFloatType, LinearFilter, Matrix4, Mesh, NoBlending, Object3D, OneFactor, OrthographicCamera, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, Vector3, WebGLRenderer, WebGLRenderTarget,
} from "three";
import { aimCamera, cameraAt } from "../film/camera";
import { cloudVeil, FPS, glitchAt, moonlight, shutterAt } from "../film/timeline";
import { setSceneTime } from "./clock";
import { U, updateUniforms } from "./uniforms";

const quadVertex = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

/** Adds one moment to the frame, smeared along its own motion so the moments join up. */
const smearFragment = /* glsl */ `
precision highp float;
uniform sampler2D tSrc; uniform sampler2D tDepth; uniform mat4 uInv; uniform mat4 uA; uniform mat4 uB; uniform float uWeight; uniform float uTaps; uniform float uSeed; varying vec2 vUv;
vec3 s(vec2 uv){ vec3 c = texture2D(tSrc, uv).rgb; return (c.r < 1e4 && c.g < 1e4 && c.b < 1e4) ? clamp(c, 0., 14.) : vec3(0.); }
void main(){
  vec4 w = uInv * vec4(vec3(vUv, texture2D(tDepth, vUv).r) * 2. - 1., 1.); w /= w.w;
  vec4 a = uA * w, b = uB * w;
  vec2 v = (a.w > 0. && b.w > 0.) ? (b.xy / b.w - a.xy / a.w) * .5 : vec2(0.);
  v *= min(1., .22 / max(length(v), 1e-5));
  // A different start per pixel turns steps into fine grain
  float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * uSeed, vec2(.06711056, .00583715))));
  vec3 c = vec3(0.);
  for (float i = 0.; i < 12.; i++) { if (i >= uTaps) break; c += s(vUv + v * ((i + j) / uTaps - .5)); }
  gl_FragColor = vec4(c / uTaps * uWeight, 1.);
}`;
const downFragment = /* glsl */ `
precision highp float;
uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uFirst; varying vec2 vUv;
vec3 s(vec2 o){
  vec3 c = clamp(texture2D(tSrc, vUv + o * uTexel).rgb, 0., 12.);
  if (uFirst > .5) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(.30, 1.15, l); c /= 1. + l * .25; }
  return c;
}
void main(){
  vec3 c = s(vec2(0.)) * .25;
  c += (s(vec2(-1., -1.)) + s(vec2(1., -1.)) + s(vec2(-1., 1.)) + s(vec2(1., 1.))) * .125;
  c += (s(vec2(-2., 0.)) + s(vec2(2., 0.)) + s(vec2(0., -2.)) + s(vec2(0., 2.))) * .0625;
  gl_FragColor = vec4(c, 1.);
}`;
const upFragment = /* glsl */ `
precision highp float;
uniform sampler2D tSrc; uniform sampler2D tAdd; uniform vec2 uTexel; varying vec2 vUv;
vec3 s(vec2 o){ return texture2D(tSrc, vUv + o * uTexel).rgb; }
void main(){
  vec3 c = s(vec2(0.)) * .25;
  c += (s(vec2(1., 0.)) + s(vec2(-1., 0.)) + s(vec2(0., 1.)) + s(vec2(0., -1.))) * .125;
  c += (s(vec2(1.)) + s(vec2(-1.)) + s(vec2(1., -1.)) + s(vec2(-1., 1.))) * .0625;
  gl_FragColor = vec4(c * .84 + texture2D(tAdd, vUv).rgb, 1.);
}`;
const gradeFragment = /* glsl */ `
precision highp float;
uniform sampler2D tScene; uniform sampler2D tBloom; uniform vec2 uRes; uniform float uFrame; uniform float uTime; uniform float uVeil; uniform float uGlitch; uniform float uMoon; varying vec2 vUv;
float h(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h(vec3(i, 1.)), h(vec3(i + vec2(1, 0), 1.)), f.x), mix(h(vec3(i + vec2(0, 1), 1.)), h(vec3(i + vec2(1, 1), 1.)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++){ s += a * n(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1; a *= .5; } return s; }
vec3 aces(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
vec3 pic(vec2 uv){ return max(texture2D(tScene, uv).rgb, 0.) + texture2D(tBloom, uv).rgb * .22; }
void main(){
  vec2 uv = vUv; float split = .0007 + .0012 * length(vUv - .5);
  if (uGlitch > 0.) {
    // Blocks slip sideways and the colours come apart, like a dropped radio frame
    float step2 = floor(uFrame / 2.);
    vec2 cell = floor(vUv * vec2(7., 15.) + vec2(h(vec3(step2, 3., 1.)), 0.));
    float r = h(vec3(cell, step2));
    if (r < uGlitch * .42) uv.x += (h(vec3(cell.y, step2, 9.)) - .5) * .20 * uGlitch;
    float row = h(vec3(floor(vUv.y * 60.), step2, 4.));
    if (row < uGlitch * .25) uv.x += (row - .1) * .12 * uGlitch;
    split += .011 * uGlitch;
  }
  vec2 dir = normalize(vUv - .5 + 1e-4) * split; if (uGlitch > 0.) dir = vec2(split, 0.);
  vec3 c = vec3(pic(uv + dir).r, pic(uv).g, pic(uv - dir).b);

  if (uVeil > 0.) {
    // Falling out of the clouds: they tear open from the middle
    vec2 q = (vUv - .5) * vec2(uRes.x / uRes.y, 1.);
    float zoom = 1. / (1. + uTime * 1.5);
    float f = fbm(q * 2.3 * zoom + 11.) * .6 + fbm(q * 5.5 * zoom + 3. - uTime * .2) * .4;
    float a = smoothstep(0., .42, uVeil * 1.42 - (1. - f) * .72 + length(q) * .20 - .10 * (1. - uVeil));
    vec3 cloud = mix(vec3(.12, .075, .072), vec3(.50, .44, .47), smoothstep(.28, .68, f)) * mix(.55, 1., uVeil) * (.55 + .45 * smoothstep(.0, .3, uTime));
    c = mix(c, cloud, a);
  }
  vec2 q = (vUv - .5) * vec2(uRes.x / uRes.y, 1.);
  c *= mix(1., .34, smoothstep(.34, 1.10, length(q)));
  c = aces(c * mix(1.42, 1.55, uMoon));
  float l = dot(c, vec3(.3, .55, .15));
  c = mix(vec3(l), c, .92);
  c = mix(c, c * mix(vec3(1.03, .97, .98), vec3(.92, 1., 1.10), uMoon), 1. - smoothstep(0., .4, l));
  c = mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, c));
  float g = h(vec3(floor(vUv * uRes), uFrame)) + h(vec3(floor(vUv * uRes) + 71., uFrame + 13.)) - 1.;
  gl_FragColor = vec4(c + g * .024, 1.);
}`;

const LEVELS = 6;
const uv = (v: unknown = null) => ({ value: v });

class Pipeline {
  scene3 = new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthTexture: new DepthTexture(1, 1, FloatType) });
  sum = new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false });
  mirror = new WebGLRenderTarget(1, 1, { type: HalfFloatType });
  down = Array.from({ length: LEVELS }, () => new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false }));
  up = Array.from({ length: LEVELS }, () => new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false }));
  quad = new Mesh(new PlaneGeometry(2, 2));
  scene = new Scene();
  ortho = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  mirrorCam = new PerspectiveCamera();
  probe = new PerspectiveCamera();
  smear = this.pass(smearFragment, { tSrc: uv(), tDepth: uv(), uInv: uv(new Matrix4()), uA: uv(new Matrix4()), uB: uv(new Matrix4()), uWeight: uv(1), uTaps: uv(6), uSeed: uv(0) });
  downMat = this.pass(downFragment, { tSrc: uv(), uTexel: uv(new Vector2()), uFirst: uv(0) });
  upMat = this.pass(upFragment, { tSrc: uv(), tAdd: uv(), uTexel: uv(new Vector2()) });
  grade = this.pass(gradeFragment, { tScene: uv(), tBloom: uv(), uRes: uv(new Vector2()), uFrame: uv(0), uTime: uv(0), uVeil: uv(0), uGlitch: uv(0), uMoon: uv(0) });
  w = 1;
  h = 1;

  constructor() {
    this.scene.add(this.quad);
    this.quad.frustumCulled = false;
    this.smear.blending = CustomBlending;
    this.smear.blendEquation = AddEquation;
    this.smear.blendSrc = this.smear.blendDst = OneFactor;
    this.smear.transparent = true;
    for (const t of [this.scene3, this.sum, this.mirror, ...this.down, ...this.up]) t.texture.minFilter = t.texture.magFilter = LinearFilter;
  }
  private pass(fragmentShader: string, uniforms: Record<string, { value: unknown }>) {
    return new ShaderMaterial({ vertexShader: quadVertex, fragmentShader, uniforms, depthTest: false, depthWrite: false, blending: NoBlending });
  }
  resize(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.scene3.setSize(w, h);
    this.sum.setSize(w, h);
    this.mirror.setSize(w >> 1, h >> 1);
    for (let i = 0; i < LEVELS; i++) {
      this.down[i].setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1)));
      this.up[i].setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1)));
    }
    U.uResolution.value.set(w, h);
    (this.grade.uniforms.uRes.value as Vector2).set(w, h);
  }
  private draw(gl: WebGLRenderer, mat: ShaderMaterial, target: WebGLRenderTarget | null) {
    this.quad.material = mat;
    gl.setRenderTarget(target);
    gl.render(this.scene, this.ortho);
  }
  private viewProjection(t: number) {
    aimCamera(this.probe, t, this.w / this.h);
    return new Matrix4().multiplyMatrices(this.probe.projectionMatrix, this.probe.matrixWorldInverse.copy(this.probe.matrixWorld).invert());
  }
  /** More moments when the picture moves fast, fewer when it holds still. */
  private samples(t: number, max: number) {
    const a = cameraAt(t);
    const b = cameraAt(t + shutterAt(t) / FPS);
    const focal = 0.5 / Math.tan((a.fov * Math.PI) / 360);
    const angle = a.target.clone().sub(a.position).angleTo(b.target.clone().sub(b.position));
    const nearest = Math.max(7, Math.min(a.position.y, a.position.distanceTo(a.target)));
    const travel = (a.position.distanceTo(b.position) / nearest + angle) * focal;
    return Math.round(Math.min(max, Math.max(4, 4 + travel * 34)));
  }
  private reflect(gl: WebGLRenderer, scene: Scene, camera: PerspectiveCamera) {
    const cam = this.mirrorCam;
    const flip = (v: Vector3) => v.set(v.x, -v.y, v.z);
    const dir = camera.getWorldDirection(new Vector3());
    cam.up.copy(flip(new Vector3(0, 1, 0).applyQuaternion(camera.quaternion)));
    cam.position.copy(flip(camera.position.clone()));
    cam.lookAt(cam.position.clone().add(flip(dir)));
    cam.projectionMatrix.copy(camera.projectionMatrix);
    cam.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    cam.updateMatrixWorld();
    U.uReflectionMatrix.value
      .copy(new Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1))
      .multiply(cam.projectionMatrix)
      .multiply(cam.matrixWorldInverse);
    const hidden: Object3D[] = [];
    scene.traverse((o) => {
      if (o.userData.skipReflection && o.visible) hidden.push(o);
    });
    hidden.forEach((o) => (o.visible = false));
    U.uMirror.value = 1;
    gl.setRenderTarget(this.mirror);
    gl.clear();
    gl.render(scene, cam);
    U.uMirror.value = 0;
    hidden.forEach((o) => (o.visible = true));
  }
  render(gl: WebGLRenderer, scene: Scene, camera: PerspectiveCamera, frame: number, maxSamples: number) {
    const start = frame / FPS;
    const n = this.samples(start, maxSamples);
    const dt = shutterAt(start) / FPS / n;
    gl.setClearColor(0x000000, 0);
    gl.setRenderTarget(this.sum);
    gl.clear();
    for (let i = 0; i < n; i++) {
      const t = start + dt * (i + 0.5);
      aimCamera(camera, t, this.w / this.h);
      setSceneTime(t);
      updateUniforms(t);
      // A different sub-pixel offset each time doubles as anti-aliasing
      camera.projectionMatrix.elements[8] += (2 * (((i + 0.5) / n) - 0.5)) / this.w;
      camera.projectionMatrix.elements[9] += (2 * (((i * 0.618034 + 0.31) % 1) - 0.5)) / this.h;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      // The mirror image is soft, so it can lag one step. From high above, once per frame is enough.
      if (i === 0 || (i % 2 === 0 && camera.position.y < 150)) {
        U.uReflection.value = null;
        this.reflect(gl, scene, camera);
      }
      U.uReflection.value = this.mirror.texture;
      gl.setRenderTarget(this.scene3);
      gl.clear();
      gl.render(scene, camera);

      const u = this.smear.uniforms;
      u.tSrc.value = this.scene3.texture;
      u.tDepth.value = this.scene3.depthTexture;
      (u.uInv.value as Matrix4).multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
      (u.uA.value as Matrix4).copy(this.viewProjection(t - dt / 2));
      (u.uB.value as Matrix4).copy(this.viewProjection(t + dt / 2));
      u.uWeight.value = 1 / n;
      u.uTaps.value = n > 4 ? 10 : 4;
      u.uSeed.value = i;
      gl.autoClear = false;
      this.draw(gl, this.smear, this.sum);
      gl.autoClear = true;
    }

    let src = this.sum;
    for (let i = 0; i < LEVELS; i++) {
      this.downMat.uniforms.tSrc.value = src.texture;
      (this.downMat.uniforms.uTexel.value as Vector2).set(1 / src.width, 1 / src.height);
      this.downMat.uniforms.uFirst.value = i === 0 ? 1 : 0;
      this.draw(gl, this.downMat, this.down[i]);
      src = this.down[i];
    }
    for (let i = LEVELS - 2; i >= 0; i--) {
      this.upMat.uniforms.tSrc.value = src.texture;
      this.upMat.uniforms.tAdd.value = this.down[i].texture;
      (this.upMat.uniforms.uTexel.value as Vector2).set(1 / src.width, 1 / src.height);
      this.draw(gl, this.upMat, this.up[i]);
      src = this.up[i];
    }
    const g = this.grade.uniforms;
    g.tScene.value = this.sum.texture;
    g.tBloom.value = src.texture;
    g.uFrame.value = frame;
    g.uTime.value = start;
    g.uVeil.value = cloudVeil(start);
    g.uGlitch.value = glitchAt(start);
    g.uMoon.value = moonlight(start);
    this.draw(gl, this.grade, null);
  }
  dispose() {
    [this.scene3, this.sum, this.mirror, ...this.down, ...this.up].forEach((t) => t.dispose());
  }
}

/** Draws one film frame: several moments with reflections, then bloom and grade. */
export const FilmPipeline: React.FC<{ width: number; height: number; samples: number }> = ({ width, height, samples }) => {
  const frame = useCurrentFrame();
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const pipeline = useMemo(() => new Pipeline(), []);
  useEffect(() => () => pipeline.dispose(), [pipeline]);
  useLayoutEffect(() => pipeline.resize(width, height), [pipeline, width, height]);
  // Priority 1 replaces the default draw call. It uses the frame number only, never a clock.
  useFrame(({ gl, scene }) => pipeline.render(gl, scene, camera, frame, samples), 1);
  return null;
};
