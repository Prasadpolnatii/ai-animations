import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { Audio } from "@remotion/media";
import React, { useLayoutEffect, useMemo } from "react";
import { AbsoluteFill, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { Ocean, Sky } from "./storm/Ocean";
import { Rain } from "./storm/Rain";
import { LANTERNS, Ship, ShipPose, flicker } from "./storm/Ship";
import { waveHeight } from "./storm/waves";

// The wreck off Malta (Acts 27:39-44): at first light they ran the ship towards a beach; it struck
// a sandbar "where two seas met", the bow stuck fast and would not move, and the stern was broken
// up by the surf. Grey dawn, rain and cold (28:2), dark rock and white surf behind. All code.

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const SHIP: [number, number] = [-2, -62];
const HEADING = Math.PI - 0.32; // broadside to the camera, bow to the left
const CUT_X = -5.5; // where the hull breaks (ship's own x, metres from midships; the stern is -x)

const rng = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

// 16:9: the camera aims a few metres left of the ship, so the ship (and its sail) sits right of
// centre, clear of the card column on the left. 9:16 is unchanged.
const WIDE_AIM = -8;
const cameraAt = (time: number, aim = 0) => {
  const swell = waveHeight(6, 2, time) * 0.4;
  const sx = 0.05 * Math.sin(time * 2.9) + 0.03 * Math.sin(time * 5.1 + 1);
  const sy = 0.04 * Math.sin(time * 2.3 + 2);
  return {
    pos: new THREE.Vector3(9 - time * 0.6 + sx, 6.5 + swell + sy, 2 - time * 1.4),
    look: new THREE.Vector3(SHIP[0] + 1.5 + aim, 6.5, SHIP[1]),
    roll: 0.02 * Math.sin(time * 0.8),
  };
};

const CameraRig: React.FC<{ time: number; aim: number }> = ({ time, aim }) => {
  const camera = useThree((s) => s.camera);
  const gl = useThree((s) => s.gl);
  const c = cameraAt(time, aim);
  useLayoutEffect(() => {
    gl.localClippingEnabled = true;
    camera.position.copy(c.pos);
    camera.up.set(Math.sin(c.roll), Math.cos(c.roll), 0);
    camera.lookAt(c.look);
    camera.updateMatrixWorld();
  });
  return null;
};

// Stuck fast: the bow rides up on the bar, the hull lists; the stern section hinges down and away
const STILL: ShipPose = { y: 0, pitch: 0, roll: 0, matrix: new THREE.Matrix4(), plunge: 0 };
const bowMatrix = (time: number) => {
  const shudder = 0.004 * Math.sin(time * 9) * Math.exp(-time * 0.8);
  return new THREE.Matrix4().compose(
    new THREE.Vector3(SHIP[0], 0.6, SHIP[1]),
    new THREE.Quaternion()
      .setFromEuler(new THREE.Euler(0, HEADING, 0))
      .multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.15 + shudder, 0, 0.17, "YXZ"))),
    new THREE.Vector3(1, 1, 1),
  );
};
const breakAt = (time: number) => interpolate(time, [0.4, 3.6], [0, 1], { ...clamp, easing: (t) => 1 - Math.pow(1 - t, 2) });
const sternMatrix = (time: number) => {
  const b = breakAt(time);
  const heave = 0.25 * Math.sin(time * 1.4) * b;
  const hinge = new THREE.Matrix4().compose(
    new THREE.Vector3(CUT_X - 1.4 * b, -2.6 * b + heave, 0.8 * b),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(0.22 * b, 0.12 * b, -0.3 * b, "YXZ")),
    new THREE.Vector3(1, 1, 1),
  );
  return bowMatrix(time).multiply(hinge).multiply(new THREE.Matrix4().makeTranslation(-CUT_X, 0, 0));
};
const planeIn = (m: THREE.Matrix4, normal: number, constant: number) => new THREE.Plane(new THREE.Vector3(normal, 0, 0), constant).applyMatrix4(m);

// ---------- Rocks and the headland ----------
const rockGeometry = (seed: number, detail = 3) => {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const r = rng(seed);
  const p = g.attributes.position as THREE.BufferAttribute;
  const lumps = Array.from({ length: 9 }, () => [r() * 2 - 1, r() * 2 - 1, r() * 2 - 1, 0.18 + r() * 0.3] as const);
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    let d = 1;
    for (const [x, y, z, a] of lumps) d += a * Math.max(0, v.x * x + v.y * y + v.z * z) ** 3;
    d += 0.06 * Math.sin(v.x * 13 + v.y * 7) * Math.cos(v.z * 11);
    p.setXYZ(i, v.x * d, v.y * d * 0.8, v.z * d);
  }
  g.computeVertexNormals();
  return g;
};
const ROCKS: { at: [number, number, number]; s: [number, number, number]; seed: number }[] = [
  { at: [-46, -3, -150], s: [16, 15, 12], seed: 3 },
  { at: [-22, -4, -170], s: [12, 11, 10], seed: 7 },
  { at: [14, -3, -150], s: [10, 13, 9], seed: 11 },
  { at: [36, -4, -175], s: [18, 14, 14], seed: 17 },
  { at: [58, -2, -140], s: [9, 9, 8], seed: 23 },
  { at: [-6, -2, -132], s: [6, 5, 5], seed: 29 },
  { at: [24, -1.5, -118], s: [4.5, 3.5, 4], seed: 31 },
];

// ---------- Surf: white water bursting on the rocks and over the broken stern ----------
const dotTexture = () => {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, "rgba(255,255,255,1)");
  grd.addColorStop(0.45, "rgba(235,242,246,0.6)");
  grd.addColorStop(1, "rgba(220,230,236,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
type Burst = { at: [number, number, number]; period: number; phase: number; power: number; n: number; spread: number };
const BURSTS: Burst[] = [
  { at: [-40, 0, -138], period: 2.6, phase: 0.1, power: 9, n: 140, spread: 12 },
  { at: [-18, 0, -158], period: 3.1, phase: 1.3, power: 8, n: 120, spread: 9 },
  { at: [16, 0, -140], period: 2.4, phase: 0.7, power: 10, n: 140, spread: 9 },
  { at: [38, 0, -162], period: 2.9, phase: 2.0, power: 9, n: 140, spread: 13 },
  { at: [-5, 0, -128], period: 2.2, phase: 1.6, power: 6, n: 90, spread: 5 },
  // the bar: surf breaking where two seas meet, under the bow
  { at: [-16, 0, -58], period: 1.9, phase: 0.4, power: 5, n: 120, spread: 10 },
  { at: [-6, 0, -66], period: 2.3, phase: 1.1, power: 4, n: 90, spread: 8 },
];
const Surf: React.FC<{ time: number; stern: THREE.Vector3 }> = ({ time, stern }) => {
  const parts = useMemo(() => {
    const all = [...BURSTS, { at: [0, 0, 0] as [number, number, number], period: 1.6, phase: 0.3, power: 7, n: 160, spread: 7 }];
    const total = all.reduce((s, b) => s + b.n, 0);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(total * 3), 3));
    geo.setAttribute("alpha", new THREE.BufferAttribute(new Float32Array(total), 1));
    const seeds = Array.from({ length: total }, (_, i) => {
      const r = rng(i * 7 + 3);
      return [r(), r(), r(), r()] as const;
    });
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uMap: { value: dotTexture() } },
      vertexShader: `attribute float alpha; varying float vA; void main(){ vA = alpha; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = 2200.0 / -mv.z * (0.6 + alpha); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform sampler2D uMap; varying float vA; void main(){ vec4 c = texture2D(uMap, gl_PointCoord); gl_FragColor = vec4(vec3(0.86,0.9,0.93), c.a * vA * 0.75); }`,
    });
    return { all, geo, seeds, mat };
  }, []);
  const pos = parts.geo.attributes.position as THREE.BufferAttribute;
  const alpha = parts.geo.attributes.alpha as THREE.BufferAttribute;
  let i = 0;
  parts.all.forEach((b, bi) => {
    const base = bi === parts.all.length - 1 ? [stern.x, 0.2, stern.z] : b.at;
    for (let k = 0; k < b.n; k++, i++) {
      const [a, c, d, e] = parts.seeds[i];
      const life = (((time + b.phase + a * 0.5) / b.period) % 1 + 1) % 1; // 0..1 through each burst
      const tt = life * b.period * 0.75;
      const ang = c * Math.PI * 2;
      const v = b.power * (0.5 + d * 0.7);
      const x = base[0] + Math.cos(ang) * b.spread * (0.3 + e * 0.7) + Math.cos(ang) * tt * 2;
      const z = base[2] + Math.sin(ang) * b.spread * 0.4 * (0.3 + e) + 1.5;
      const y = base[1] + Math.max(0, v * tt - 4.9 * tt * tt);
      pos.setXYZ(i, x, y, z);
      alpha.setX(i, Math.max(0, 1 - life * 1.25) * (life < 0.04 ? life / 0.04 : 1));
    }
  });
  pos.needsUpdate = true;
  alpha.needsUpdate = true;
  return <points geometry={parts.geo} material={parts.mat} frustumCulled={false} />;
};

// ---------- Planks and swimmers making for the shore ----------
const FLOATS = Array.from({ length: 16 }, (_, i) => {
  const r = rng(100 + i);
  return { x: -18 + r() * 34, z: -46 - r() * 16, plank: i % 3 !== 0, rot: r() * Math.PI, len: 2 + r() * 3, seed: r() };
});
const Floats: React.FC<{ time: number; mat: THREE.Material; skin: THREE.Material }> = ({ time, mat, skin }) => (
  <>
    {FLOATS.map((f, i) => {
      const x = f.x + time * (f.plank ? 0.2 : 0.5);
      const z = f.z - time * (f.plank ? 0.4 : 0.9);
      const y = waveHeight(x, z, time) - 0.05;
      return f.plank ? (
        <mesh key={i} material={mat} position={[x, y, z]} rotation={[0.1 * Math.sin(time + i), f.rot, 0]}>
          <boxGeometry args={[f.len, 0.18, 0.4]} />
        </mesh>
      ) : (
        <mesh key={i} material={skin} position={[x, y + 0.12, z]}>
          <sphereGeometry args={[0.24, 10, 8]} />
        </mesh>
      );
    })}
  </>
);

const Scene: React.FC<{ frame: number; fps: number; aim: number }> = ({ frame, fps, aim }) => {
  const time = frame / fps;
  const cam = cameraAt(time).pos;
  const bow = bowMatrix(time);
  const stern = sternMatrix(time);
  const bowClip = [planeIn(bow, 1, -CUT_X)];
  const sternClip = [planeIn(stern, -1, CUT_X + 0.25)];
  const sternAt = new THREE.Vector3(CUT_X - 4, 0, 0).applyMatrix4(stern);
  const lamps = LANTERNS.map((l) => ({ pos: new THREE.Vector3(...l.at).applyMatrix4(bow), intensity: (l.power / 220) * flicker(time, l.seed) }));
  const mats = useMemo(
    () => ({
      rock: new THREE.MeshStandardMaterial({ color: "#2b2b2a", roughness: 0.95, flatShading: true }),
      land: new THREE.MeshStandardMaterial({ color: "#3a3c39", roughness: 1 }),
      plank: new THREE.MeshStandardMaterial({ color: "#4a3420", roughness: 0.8 }),
      skin: new THREE.MeshStandardMaterial({ color: "#3b2a20", roughness: 0.7 }),
      rocks: ROCKS.map((r) => rockGeometry(r.seed)),
      headland: rockGeometry(91, 4),
    }),
    [],
  );
  return (
    <>
      <CameraRig time={time} aim={aim} />
      <fog attach="fog" args={["#6c7680", 140, 520]} />
      <Sky time={time} flash={0} flashDir={new THREE.Vector3(0, 1, 0)} center={[cam.x, 0, cam.z]} />
      <Ocean
        time={time}
        flash={0}
        flashDir={new THREE.Vector3(0, 1, 0)}
        center={[Math.round(cam.x / 4) * 4, Math.round(cam.z / 4) * 4]}
        ship={{ x: SHIP[0], z: SHIP[1], heading: HEADING, lamps }}
      />
      {/* the bow, stuck fast on the bar */}
      <group matrixAutoUpdate={false} matrix={bow}>
        <Ship time={time} position={[0, 0]} heading={0} pose={STILL} clip={bowClip} />
      </group>
      {/* the stern, broken off by the surf */}
      <group matrixAutoUpdate={false} matrix={stern}>
        <Ship time={time} position={[0, 0]} heading={0} pose={STILL} clip={sternClip} />
      </group>
      {ROCKS.map((r, i) => (
        <mesh key={i} geometry={mats.rocks[i]} material={mats.rock} position={r.at} scale={r.s} />
      ))}
      {/* Malta's low headland behind, in the haze */}
      <mesh geometry={mats.headland} material={mats.land} position={[10, -18, -300]} scale={[260, 44, 60]} />
      <Floats time={time} mat={mats.plank} skin={mats.skin} />
      <Surf time={time} stern={sternAt} />
      <Rain time={time} flash={0} camera={cam} wind={0.2} />
      {/* grey first light: a cold sky fill, a low warm glow behind the headland, a soft key from the camera side */}
      <hemisphereLight args={["#9aa6b4", "#2a3034", 3.6]} />
      <directionalLight position={[-120, 40, -300]} intensity={1.4} color="#e2b98e" />
      <directionalLight position={[40, 30, 80]} intensity={3.2} color="#c4d0dc" />
    </>
  );
};

// The wreck's sound (earshot): surf on the rocks, heavy water, the hull cracking, wind, light rain
const WreckSound: React.FC<{ frames: number; gain: number }> = ({ frames, gain }) => {
  const out = (f: number) => gain * interpolate(f, [0, 5, frames - 10, frames], [0.5, 1, 1, 0], clamp);
  return (
    <>
      <Audio src={staticFile("audio/sfx/surf.wav")} volume={(f) => 0.6 * out(f)} />
      <Audio src={staticFile("audio/waves.wav")} volume={(f) => 0.45 * out(f)} />
      <Audio src={staticFile("audio/wind.wav")} volume={(f) => 0.25 * out(f)} />
      <Audio src={staticFile("audio/rain.wav")} volume={(f) => 0.25 * out(f)} />
      {[14, 46, 80].map((at, i) => (
        <Sequence key={at} from={at} layout="none">
          <Audio src={staticFile("audio/sfx/hull-break.wav")} volume={(f) => [0.7, 0.55, 0.45][i] * out(f + at)} />
        </Sequence>
      ))}
    </>
  );
};

const Grain: React.FC<{ frame: number }> = ({ frame }) => (
  <svg width="100%" height="100%" style={{ position: "absolute", inset: 0, mixBlendMode: "overlay", opacity: 0.2 }}>
    <filter id="wgrain">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={frame} stitchTiles="stitch" />
      <feColorMatrix type="saturate" values="0" />
    </filter>
    <rect width="100%" height="100%" filter="url(#wgrain)" />
  </svg>
);

export const WreckShot: React.FC<{ gain?: number }> = ({ gain = 1 }) => {
  const frame = useCurrentFrame();
  const { width, height, fps, durationInFrames } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: "#0d1013" }}>
      <WreckSound frames={durationInFrames} gain={gain} />
      <ThreeCanvas
        width={width}
        height={height}
        camera={{ fov: width > height ? 30 : 55, near: 0.1, far: 4000, position: [9, 3.6, 6] }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.25 }}
        style={{ filter: "contrast(1.06) saturate(0.8) brightness(1.18) sepia(0.12)" }}
      >
        <Scene frame={frame} fps={fps} aim={width > height ? WIDE_AIM : 0} />
      </ThreeCanvas>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, transparent 45%, rgba(0,0,0,0.6) 100%)" }} />
      <Grain frame={frame} />
    </AbsoluteFill>
  );
};

export const WreckTest: React.FC = () => <WreckShot />;
