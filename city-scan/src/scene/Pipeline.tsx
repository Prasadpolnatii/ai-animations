import { useEffect, useLayoutEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useCurrentFrame } from "remotion";
import {
  HalfFloatType,
  LinearFilter,
  Matrix4,
  Mesh,
  Object3D,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import { cameraAt } from "../film/camera";
import { FPS } from "../film/timeline";
import { U } from "./uniforms";

const quadVertex = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

const downFragment = /* glsl */ `
precision highp float;
uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uFirst; varying vec2 vUv;
vec3 s(vec2 o){
  vec3 c = texture2D(tSrc, vUv + o * uTexel).rgb;
  // A bad pixel must never spread through the bloom
  if (!(c.r < 1e4 && c.g < 1e4 && c.b < 1e4)) c = vec3(0.);
  c = clamp(c, 0., 12.);
  if (uFirst > .5) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(.42, 1.25, l); c /= 1. + l * .25; }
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
void main(){
  vec3 c = texture2D(tSrc, vUv).rgb * .25;
  c += (texture2D(tSrc, vUv + vec2(uTexel.x, 0.)).rgb + texture2D(tSrc, vUv - vec2(uTexel.x, 0.)).rgb + texture2D(tSrc, vUv + vec2(0., uTexel.y)).rgb + texture2D(tSrc, vUv - vec2(0., uTexel.y)).rgb) * .125;
  c += (texture2D(tSrc, vUv + uTexel).rgb + texture2D(tSrc, vUv - uTexel).rgb + texture2D(tSrc, vUv + uTexel * vec2(1., -1.)).rgb + texture2D(tSrc, vUv + uTexel * vec2(-1., 1.)).rgb) * .0625;
  gl_FragColor = vec4(c * .82 + texture2D(tAdd, vUv).rgb, 1.);
}`;
const finalFragment = /* glsl */ `
precision highp float;
uniform sampler2D tScene; uniform sampler2D tBloom; uniform vec2 uRes; uniform float uFrame; varying vec2 vUv;
float h(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
vec3 aces(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
void main(){
  vec3 c = max(texture2D(tScene, vUv).rgb, 0.) + texture2D(tBloom, vUv).rgb * .26;
  vec2 q = (vUv - .5) * vec2(uRes.x / uRes.y, 1.);
  c *= mix(1., .52, smoothstep(.38, 1.08, length(q)));
  c = aces(c * 1.5);
  // Lift the shadows slightly towards blue
  c = mix(c, c * vec3(.93, .99, 1.09), 1. - smoothstep(0., .35, dot(c, vec3(.333))));
  c = mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, c));
  float g = h(vec3(floor(vUv * uRes), uFrame)) + h(vec3(floor(vUv * uRes) + 71., uFrame + 13.)) - 1.;
  c += g * .020;
  gl_FragColor = vec4(c, 1.);
}`;

const LEVELS = 6;

class Pipeline {
  main = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 });
  mirror = new WebGLRenderTarget(1, 1, { type: HalfFloatType });
  down = Array.from({ length: LEVELS }, () => new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false }));
  up = Array.from({ length: LEVELS }, () => new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false }));
  quad = new Mesh(new PlaneGeometry(2, 2));
  scene = new Scene();
  ortho = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  mirrorCam = new PerspectiveCamera();
  downMat = this.pass(downFragment, { tSrc: { value: null }, uTexel: { value: new Vector2() }, uFirst: { value: 0 } });
  upMat = this.pass(upFragment, { tSrc: { value: null }, tAdd: { value: null }, uTexel: { value: new Vector2() } });
  finalMat = this.pass(finalFragment, { tScene: { value: null }, tBloom: { value: null }, uRes: { value: new Vector2() }, uFrame: { value: 0 } });

  constructor() {
    this.scene.add(this.quad);
    this.quad.frustumCulled = false;
    for (const t of [this.mirror, ...this.down, ...this.up]) t.texture.minFilter = t.texture.magFilter = LinearFilter;
  }
  private pass(fragmentShader: string, uniforms: Record<string, { value: unknown }>) {
    return new ShaderMaterial({ vertexShader: quadVertex, fragmentShader, uniforms, depthTest: false, depthWrite: false });
  }
  resize(w: number, h: number) {
    this.main.setSize(w, h);
    this.mirror.setSize(w >> 1, h >> 1);
    for (let i = 0; i < LEVELS; i++) {
      this.down[i].setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1)));
      this.up[i].setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1)));
    }
    U.uResolution.value.set(w, h);
    this.finalMat.uniforms.uRes.value.set(w, h);
  }
  private draw(gl: WebGLRenderer, mat: ShaderMaterial, target: WebGLRenderTarget | null) {
    this.quad.material = mat;
    gl.setRenderTarget(target);
    gl.render(this.scene, this.ortho);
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
    gl.setRenderTarget(this.mirror);
    gl.clear();
    gl.render(scene, cam);
    hidden.forEach((o) => (o.visible = true));
    U.uReflection.value = this.mirror.texture;
  }
  render(gl: WebGLRenderer, scene: Scene, camera: PerspectiveCamera, frame: number) {
    U.uReflection.value = null;
    this.reflect(gl, scene, camera);
    gl.setRenderTarget(this.main);
    gl.clear();
    gl.render(scene, camera);

    let src = this.main;
    for (let i = 0; i < LEVELS; i++) {
      this.downMat.uniforms.tSrc.value = src.texture;
      this.downMat.uniforms.uTexel.value.set(1 / src.width, 1 / src.height);
      this.downMat.uniforms.uFirst.value = i === 0 ? 1 : 0;
      this.draw(gl, this.downMat, this.down[i]);
      src = this.down[i];
    }
    for (let i = LEVELS - 2; i >= 0; i--) {
      this.upMat.uniforms.tSrc.value = src.texture;
      this.upMat.uniforms.tAdd.value = this.down[i].texture;
      this.upMat.uniforms.uTexel.value.set(1 / src.width, 1 / src.height);
      this.draw(gl, this.upMat, this.up[i]);
      src = this.up[i];
    }
    this.finalMat.uniforms.tScene.value = this.main.texture;
    this.finalMat.uniforms.tBloom.value = src.texture;
    this.finalMat.uniforms.uFrame.value = frame;
    this.draw(gl, this.finalMat, null);
  }
  dispose() {
    [this.main, this.mirror, ...this.down, ...this.up].forEach((t) => t.dispose());
  }
}

/** Places the camera for this frame, then draws reflections, scene, bloom and grade. */
export const FilmPipeline: React.FC<{ width: number; height: number }> = ({ width, height }) => {
  const frame = useCurrentFrame();
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const pipeline = useMemo(() => new Pipeline(), []);
  useEffect(() => () => pipeline.dispose(), [pipeline]);
  useLayoutEffect(() => pipeline.resize(width, height), [pipeline, width, height]);
  useLayoutEffect(() => {
    const { position, target, fov } = cameraAt(frame);
    camera.position.copy(position);
    camera.fov = fov;
    // Keeps depth precise both at street level and from the clouds
    camera.near = Math.min(12, Math.max(0.3, position.y * 0.02));
    camera.far = 40000;
    camera.aspect = width / height;
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    U.uTime.value = frame / FPS;
  }, [camera, frame, height, width]);
  // Priority 1 replaces the default draw call. It uses the frame number only, never a clock.
  useFrame(({ gl, scene }) => pipeline.render(gl, scene, camera, frame), 1);
  return null;
};
