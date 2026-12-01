import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import React, { useLayoutEffect, useMemo } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";

// Shared kit for the code-built 3D shots: seeded randomness, noise, a sky dome (gradient, sun or
// moon glow, procedural stars), terrain, distant silhouettes, lanterns, the Bethlehem star, and
// the shot wrapper (lens matched to 9:16 or 16:9, grade, grain, vignette).

export const rng = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

// value noise + fbm (deterministic, for terrain heights)
const hash2 = (x: number, y: number, seed: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
const smooth = (t: number) => t * t * (3 - 2 * t);
export const noise2 = (x: number, y: number, seed = 0) => {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const a = hash2(xi, yi, seed);
  const b = hash2(xi + 1, yi, seed);
  const c = hash2(xi, yi + 1, seed);
  const d = hash2(xi + 1, yi + 1, seed);
  const u = smooth(xf);
  const v = smooth(yf);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
export const fbm = (x: number, y: number, seed = 0, oct = 5) => {
  let s = 0;
  let a = 0.5;
  let f = 1;
  for (let i = 0; i < oct; i++) {
    s += a * noise2(x * f, y * f, seed + i * 17);
    f *= 2;
    a *= 0.5;
  }
  return s;
};

// ---------- Sky ----------
export type SkySpec = {
  top: string;
  horizon: string;
  bottom?: string;
  glowDir?: [number, number, number]; // sun or moon direction
  glowColor?: string;
  glowSize?: number; // 0..1 (bigger = wider)
  disc?: number; // 0..1 visible sun/moon disc
  stars?: number; // 0..1
  twinkleTime?: number;
};
const SKY_VS = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const SKY_FS = /* glsl */ `
varying vec3 vDir;
uniform vec3 uTop, uHorizon, uBottom, uGlowDir, uGlowColor;
uniform float uGlowSize, uDisc, uStars, uTime;
float h31(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
void main() {
  vec3 d = normalize(vDir);
  float y = d.y;
  vec3 col = y > 0.0 ? mix(uHorizon, uTop, pow(clamp(y, 0.0, 1.0), 0.55)) : mix(uHorizon, uBottom, clamp(-y * 4.0, 0.0, 1.0));
  float g = max(dot(d, normalize(uGlowDir)), 0.0);
  col += uGlowColor * (pow(g, mix(400.0, 6.0, uGlowSize)) * 1.2 + pow(g, 2.0) * 0.08 * uGlowSize);
  col += uGlowColor * smoothstep(0.9996, 0.99985, g) * uDisc * 2.5;
  if (uStars > 0.0 && y > 0.0) {
    vec3 p = d * 420.0;
    vec3 c = floor(p);
    float h = h31(c);
    if (h > 0.985) {
      vec3 f = fract(p) - 0.5;
      float r = length(f);
      float tw = 0.75 + 0.25 * sin(uTime * (2.0 + h * 5.0) + h * 40.0);
      float b = smoothstep(0.32, 0.0, r) * (h - 0.985) / 0.015;
      col += vec3(0.85, 0.9, 1.0) * b * uStars * tw * smoothstep(0.0, 0.18, y) * 1.6;
    }
  }
  gl_FragColor = vec4(col, 1.0);
}`;
export const Sky: React.FC<SkySpec> = (p) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: SKY_VS,
        fragmentShader: SKY_FS,
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          uTop: { value: new THREE.Color() },
          uHorizon: { value: new THREE.Color() },
          uBottom: { value: new THREE.Color() },
          uGlowDir: { value: new THREE.Vector3(0, 1, 0) },
          uGlowColor: { value: new THREE.Color() },
          uGlowSize: { value: 0.5 },
          uDisc: { value: 0 },
          uStars: { value: 0 },
          uTime: { value: 0 },
        },
      }),
    [],
  );
  mat.uniforms.uTop.value.set(p.top);
  mat.uniforms.uHorizon.value.set(p.horizon);
  mat.uniforms.uBottom.value.set(p.bottom ?? p.horizon);
  mat.uniforms.uGlowDir.value.set(...(p.glowDir ?? [0, 1, 0]));
  mat.uniforms.uGlowColor.value.set(p.glowColor ?? "#000000");
  mat.uniforms.uGlowSize.value = p.glowSize ?? 0.5;
  mat.uniforms.uDisc.value = p.disc ?? 0;
  mat.uniforms.uStars.value = p.stars ?? 0;
  mat.uniforms.uTime.value = p.twinkleTime ?? 0;
  return (
    <mesh material={mat} renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[3000, 48, 24]} />
    </mesh>
  );
};

// ---------- Terrain ----------
export type TerrainSpec = {
  size: number;
  seg: number;
  height: (x: number, z: number) => number;
  color: (h: number, x: number, z: number) => [number, number, number];
  position?: [number, number, number];
  roughness?: number;
};
export const Terrain: React.FC<TerrainSpec> = ({ size, seg, height, color, position = [0, 0, 0], roughness = 0.95 }) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(size, size, seg, seg);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const cols = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const h = height(x + position[0], z + position[2]);
      pos.setY(i, h);
      const [r, gg, b] = color(h, x, z);
      cols[i * 3] = r;
      cols[i * 3 + 1] = gg;
      cols[i * 3 + 2] = b;
    }
    g.setAttribute("color", new THREE.BufferAttribute(cols, 3));
    g.computeVertexNormals();
    return g;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness, metalness: 0 }), [roughness]);
  return <mesh geometry={geo} material={mat} position={position} receiveShadow />;
};

// ---------- Distant silhouettes (always small and backlit: atmosphere, not detail) ----------
const DARK = new THREE.MeshStandardMaterial({ color: "#0a0908", roughness: 1 });
export const Person: React.FC<{ t: number; walk?: number; staff?: boolean; scale?: number; seed?: number; veil?: boolean }> = ({
  t,
  walk = 0,
  staff = false,
  scale = 1,
  seed = 0,
  veil = false,
}) => {
  const bob = walk * 0.035 * Math.abs(Math.sin(t * 5.2 + seed));
  const sway = walk * 0.03 * Math.sin(t * 2.6 + seed);
  return (
    <group scale={scale} position={[0, bob, 0]} rotation={[0, 0, sway]}>
      {/* robe: a long cone, shoulders, head (with a veil for Mary) */}
      <mesh material={DARK} position={[0, 0.72, 0]}>
        <coneGeometry args={[0.3, 1.45, 10]} />
      </mesh>
      <mesh material={DARK} position={[0, 1.36, 0]} scale={[1.25, 0.55, 0.9]}>
        <sphereGeometry args={[0.16, 10, 8]} />
      </mesh>
      <mesh material={DARK} position={[0, 1.6, 0]}>
        <sphereGeometry args={[0.12, 10, 8]} />
      </mesh>
      {veil ? (
        <mesh material={DARK} position={[0, 1.5, -0.02]}>
          <coneGeometry args={[0.2, 0.45, 10]} />
        </mesh>
      ) : null}
      {staff ? (
        <mesh material={DARK} position={[0.28, 0.95, 0.05]} rotation={[0, 0, -0.08]}>
          <cylinderGeometry args={[0.02, 0.025, 1.9, 5]} />
        </mesh>
      ) : null}
    </group>
  );
};

export const Donkey: React.FC<{ t: number; walk?: number; scale?: number }> = ({ t, walk = 0, scale = 1 }) => {
  const step = walk * Math.sin(t * 5.2);
  return (
    <group scale={scale}>
      <mesh material={DARK} position={[0, 0.78, 0]} scale={[0.95, 0.42, 0.34]}>
        <sphereGeometry args={[0.6, 12, 8]} />
      </mesh>
      <mesh material={DARK} position={[0.62, 1.05, 0]} rotation={[0, 0, -0.9]}>
        <cylinderGeometry args={[0.1, 0.14, 0.5, 8]} />
      </mesh>
      <mesh material={DARK} position={[0.82, 1.18, 0]} rotation={[0, 0, -1.8]} scale={[1, 1.6, 1]}>
        <sphereGeometry args={[0.12, 8, 6]} />
      </mesh>
      {[-0.08, 0.08].map((z) => (
        <mesh key={z} material={DARK} position={[0.86, 1.42, z]} rotation={[0.1 * Math.sign(z), 0, -0.25]}>
          <coneGeometry args={[0.035, 0.24, 5]} />
        </mesh>
      ))}
      {[
        [0.38, 0.13, 1],
        [0.38, -0.13, -1],
        [-0.38, 0.13, -1],
        [-0.38, -0.13, 1],
      ].map(([x, z, ph], i) => (
        <mesh key={i} material={DARK} position={[x + 0.06 * step * ph, 0.3, z]} rotation={[0, 0, 0.25 * step * ph]}>
          <cylinderGeometry args={[0.04, 0.035, 0.62, 5]} />
        </mesh>
      ))}
    </group>
  );
};

export const Camel: React.FC<{ t: number; walk?: number; scale?: number; rider?: boolean; seed?: number }> = ({
  t,
  walk = 0,
  scale = 1,
  rider = true,
  seed = 0,
}) => {
  const ph = t * 3.4 + seed;
  const step = walk * Math.sin(ph);
  return (
    <group scale={scale} position={[0, walk * 0.04 * Math.abs(Math.sin(ph)), 0]}>
      <mesh material={DARK} position={[0, 1.75, 0]} scale={[1.3, 0.5, 0.42]}>
        <sphereGeometry args={[0.6, 14, 8]} />
      </mesh>
      <mesh material={DARK} position={[0.05, 2.2, 0]} scale={[0.6, 0.5, 0.35]}>
        <sphereGeometry args={[0.5, 12, 8]} />
      </mesh>
      {/* the long curved neck and head */}
      <mesh material={DARK} position={[0.95, 2.0, 0]} rotation={[0, 0, -0.55]}>
        <cylinderGeometry args={[0.09, 0.16, 0.9, 8]} />
      </mesh>
      <mesh material={DARK} position={[1.28, 2.45, 0]} rotation={[0, 0, -1.3]} scale={[1, 1.8, 1]}>
        <sphereGeometry args={[0.12, 8, 6]} />
      </mesh>
      {[
        [0.55, 0.16, 1],
        [0.55, -0.16, -1],
        [-0.55, 0.16, -1],
        [-0.55, -0.16, 1],
      ].map(([x, z, p], i) => (
        <mesh key={i} material={DARK} position={[x + 0.12 * step * p, 0.72, z]} rotation={[0, 0, 0.22 * step * p]}>
          <cylinderGeometry args={[0.05, 0.04, 1.45, 5]} />
        </mesh>
      ))}
      {rider ? (
        <group position={[-0.05, 2.25, 0]} scale={0.72}>
          <Person t={t} seed={seed} />
        </group>
      ) : null}
    </group>
  );
};

const WOOL = new THREE.MeshStandardMaterial({ color: "#c9c3b5", roughness: 1 });
export const Sheep: React.FC<{ t: number; seed: number }> = ({ t, seed }) => {
  const graze = Math.sin(t * 0.8 + seed * 3) > 0.3;
  return (
    <group>
      <mesh material={WOOL} position={[0, 0.42, 0]} scale={[1, 0.72, 0.68]}>
        <sphereGeometry args={[0.36, 10, 8]} />
      </mesh>
      <mesh material={DARK} position={[0.38, graze ? 0.22 : 0.5, 0]} scale={[1.3, 1, 0.9]}>
        <sphereGeometry args={[0.11, 8, 6]} />
      </mesh>
      {[0.16, -0.16].flatMap((x) =>
        [0.12, -0.12].map((z) => (
          <mesh key={`${x}${z}`} material={DARK} position={[x, 0.12, z]}>
            <cylinderGeometry args={[0.025, 0.025, 0.26, 4]} />
          </mesh>
        )),
      )}
    </group>
  );
};

// ---------- Light ----------
export const glowTexture = (inner: string, outer: string) => {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, inner);
  grd.addColorStop(0.25, outer);
  grd.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
export const flicker = (t: number, seed: number) => 0.82 + 0.09 * Math.sin(t * 23 + seed) + 0.06 * Math.sin(t * 37.3 + seed * 2.1) + 0.04 * Math.sin(t * 71.7 + seed * 3.7);

export const Lantern: React.FC<{ t: number; seed?: number; power?: number; halo?: number; color?: string }> = ({
  t,
  seed = 1,
  power = 30,
  halo = 1.6,
  color = "#ffb066",
}) => {
  const mat = useMemo(
    () => new THREE.SpriteMaterial({ map: glowTexture("rgba(255,226,170,1)", "rgba(255,160,70,0.45)"), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false }),
    [],
  );
  const f = flicker(t, seed);
  return (
    <group>
      <sprite material={mat} scale={[halo * f, halo * f, 1]} />
      <pointLight color={color} intensity={power * f} distance={0} decay={2} />
    </group>
  );
};

// The star of Bethlehem: a bright core with long soft spikes
const starTexture = () => {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d")!;
  g.translate(256, 256);
  const core = g.createRadialGradient(0, 0, 0, 0, 0, 120);
  core.addColorStop(0, "rgba(255,255,255,1)");
  core.addColorStop(0.12, "rgba(255,246,220,0.9)");
  core.addColorStop(0.4, "rgba(200,220,255,0.25)");
  core.addColorStop(1, "rgba(150,180,255,0)");
  g.fillStyle = core;
  g.beginPath();
  g.arc(0, 0, 120, 0, Math.PI * 2);
  g.fill();
  for (const [a, len, w] of [
    [0, 250, 6],
    [Math.PI / 2, 250, 6],
    [Math.PI / 4, 140, 3],
    [-Math.PI / 4, 140, 3],
  ] as const) {
    g.save();
    g.rotate(a);
    const sp = g.createLinearGradient(-len, 0, len, 0);
    sp.addColorStop(0, "rgba(255,255,255,0)");
    sp.addColorStop(0.5, "rgba(255,250,235,0.95)");
    sp.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = sp;
    g.beginPath();
    g.ellipse(0, 0, len, w, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
export const BethlehemStar: React.FC<{ size: number; brightness: number; spin?: number }> = ({ size, brightness, spin = 0 }) => {
  const mat = useMemo(
    () => new THREE.SpriteMaterial({ map: starTexture(), blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, toneMapped: false }),
    [],
  );
  mat.opacity = brightness;
  mat.rotation = spin;
  return <sprite material={mat} scale={[size, size, 1]} renderOrder={5} />;
};

// ---------- Shot wrapper ----------
export type Cam = { pos: [number, number, number]; look: [number, number, number]; fov?: number };
const Rig: React.FC<{ cam: Cam; wideFov: number; tallFov: number }> = ({ cam, wideFov, tallFov }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  useLayoutEffect(() => {
    camera.fov = cam.fov ?? (size.width > size.height ? wideFov : tallFov);
    camera.position.set(...cam.pos);
    camera.lookAt(new THREE.Vector3(...cam.look));
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  });
  return null;
};

export const Grain: React.FC<{ frame: number; opacity: number }> = ({ frame, opacity }) => (
  <svg width="100%" height="100%" style={{ position: "absolute", inset: 0, mixBlendMode: "overlay", opacity }}>
    <filter id={`grain-${frame % 7}`}>
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={frame} stitchTiles="stitch" />
      <feColorMatrix type="saturate" values="0" />
    </filter>
    <rect width="100%" height="100%" filter={`url(#grain-${frame % 7})`} />
  </svg>
);

// A 3D shot: `scene(t)` builds the scene at time t (seconds); `camera(t, wide)` places the camera.
export const Shot3D: React.FC<{
  camera: (t: number, wide: boolean) => Cam;
  scene: (t: number, wide: boolean) => React.ReactNode;
  exposure?: number;
  filter?: string;
  background?: string;
  wideFov?: number;
  tallFov?: number;
  grain?: number;
  vignette?: number;
  overlay?: (t: number, wide: boolean) => React.ReactNode;
}> = ({ camera, scene, exposure = 1.1, filter, background = "#05070a", wideFov = 32, tallFov = 52, grain = 0.18, vignette = 0.6, overlay }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const t = frame / fps;
  const wide = width > height;
  return (
    <AbsoluteFill style={{ background }}>
      <ThreeCanvas
        width={width}
        height={height}
        camera={{ fov: wide ? wideFov : tallFov, near: 0.1, far: 6000, position: [0, 2, 10] }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: exposure }}
        style={{ filter }}
      >
        <Rig cam={camera(t, wide)} wideFov={wideFov} tallFov={tallFov} />
        {scene(t, wide)}
      </ThreeCanvas>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 48%, transparent 45%, rgba(0,0,0,${vignette}) 100%)` }} />
      <Grain frame={frame} opacity={grain} />
      {overlay ? overlay(t, wide) : null}
    </AbsoluteFill>
  );
};

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

// Where a 3D point lands on screen (fractions of width and height), for 2D labels over a shot
export const toScreen = (cam: Cam, wide: boolean, aspect: number, p: [number, number, number], wideFov = 32, tallFov = 52) => {
  const c = new THREE.PerspectiveCamera(cam.fov ?? (wide ? wideFov : tallFov), aspect, 0.1, 6000);
  c.position.set(...cam.pos);
  c.lookAt(new THREE.Vector3(...cam.look));
  c.updateMatrixWorld();
  c.updateProjectionMatrix();
  const v = new THREE.Vector3(...p).project(c);
  return { x: (v.x + 1) / 2, y: (1 - v.y) / 2, visible: v.z < 1 };
};

// A small label pinned to a 3D point (navy pill, gold edge), fading in from `at` seconds
export const PinLabel: React.FC<{ x: number; y: number; text: string; t: number; at: number; until?: number; dx?: number; dy?: number }> = ({
  x,
  y,
  text,
  t,
  at,
  until = 1e9,
  dx = 0,
  dy = -60,
}) => {
  const o = Math.min(1, Math.max(0, (t - at) / 0.35)) * Math.min(1, Math.max(0, (until - t) / 0.35));
  if (o <= 0) return null;
  return (
    <div style={{ position: "absolute", left: `${x * 100}%`, top: `${y * 100}%`, opacity: o }}>
      <svg width={2} height={Math.abs(dy)} style={{ position: "absolute", left: dx - 1, top: Math.min(0, dy), overflow: "visible" }}>
        <line x1={1 - dx} y1={dy < 0 ? -dy : 0} x2={1} y2={dy < 0 ? 0 : dy} stroke="#F5C736" strokeWidth={2} />
      </svg>
      <div
        style={{
          position: "absolute",
          left: dx,
          top: dy,
          transform: "translate(-50%, -100%)",
          whiteSpace: "nowrap",
          fontFamily: "Oswald",
          fontWeight: 600,
          fontSize: 30,
          letterSpacing: 2,
          color: "#ffffff",
          background: "rgba(11,16,38,0.9)",
          border: "1.5px solid rgba(245,199,54,0.6)",
          borderRadius: 26,
          padding: "6px 18px",
          textTransform: "uppercase",
        }}
      >
        {text}
      </div>
    </div>
  );
};

// A shot starts 8 frames before its beat and the beat 3 frames before its line: the time (s) into
// a shot at which a word of its line is spoken
export const SHOT_LEAD_FRAMES = 11;

// Weathered limestone, for walls and floors
export const stoneTexture = (seed = 3, tone = 150) => {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d")!;
  const r = rng(seed);
  g.fillStyle = `rgb(${tone},${tone - 10},${tone - 28})`;
  g.fillRect(0, 0, 512, 512);
  // rough-cut blocks
  for (let y = 0; y < 512; y += 64) {
    const off = (y / 64) % 2 ? 48 : 0;
    for (let x = -off; x < 512; x += 96 + r() * 20) {
      const v = (r() - 0.5) * 34;
      g.fillStyle = `rgb(${tone + v},${tone - 10 + v},${tone - 28 + v})`;
      g.fillRect(x + 3, y + 3, 90, 58);
    }
  }
  for (let k = 0; k < 4000; k++) {
    g.fillStyle = `rgba(${40 + r() * 60},${35 + r() * 50},${25 + r() * 30},${r() * 0.12})`;
    g.fillRect(r() * 512, r() * 512, 1 + r() * 5, 1 + r() * 5);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

// A halo with no light of its own: distant lamps and town lights
export const Glow: React.FC<{ position: [number, number, number]; size: number; inner?: string; outer?: string }> = ({ position, size, inner = "rgba(255,226,170,1)", outer = "rgba(255,160,70,0.45)" }) => {
  const mat = useMemo(
    () => new THREE.SpriteMaterial({ map: glowTexture(inner, outer), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false, fog: false }),
    [inner, outer],
  );
  return <sprite material={mat} position={position} scale={[size, size, 1]} />;
};
