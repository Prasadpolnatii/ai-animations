import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import React, { useLayoutEffect } from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Easing, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { Backdrop, Bubbles, FOG_COLOR, FOG_DENSITY, LightShafts, Particles, SurfaceFromBelow } from "./deep/Water";
import { Fish } from "./deep/Fish";
import { Jonah } from "./deep/Jonah";

// Test shot (Jonah 1:15-17): under the storm. Jonah plunges in and sinks; out of the dark deep a
// great fish rises, opens its jaws, swallows him and comes on until the camera is inside: black.

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.45, 0, 0.25, 1);

const T_PLUNGE = 0.3; // s: he hits the water
const T_SWALLOW = 4.85; // s: the mouth reaches him

// Falling in fast, slowed by the water to a steady sink, drifting a little
const jonahAt = (t: number) => {
  const dt = Math.max(0, t - T_PLUNGE);
  const v0 = 7;
  const vt = 1.3;
  const tau = 0.5;
  const fall = vt * dt + (v0 - vt) * tau * (1 - Math.exp(-dt / tau));
  return new THREE.Vector3(0.6 + 0.15 * dt, 0.4 - fall, -5 - 0.2 * dt);
};

const cameraAt = (t: number) => {
  const pos = new THREE.Vector3(
    interpolate(t, [0, 3, 6], [0, 0.2, 0.6], { ...clamp, easing: ease }),
    interpolate(t, [0, 3, 6], [-4.5, -7, -8.6], { ...clamp, easing: ease }),
    interpolate(t, [0, 3, 6], [5.5, 6, 5], { ...clamp, easing: ease }),
  );
  // look up at the surface, then follow him down
  const up = new THREE.Vector3(0.4, -0.3, -6);
  const follow = jonahAt(t).add(new THREE.Vector3(0, -0.8, 0));
  const look = up.lerp(follow, interpolate(t, [0.8, 2.4], [0, 1], { ...clamp, easing: ease }));
  return { pos, look };
};

// The fish's snout: out of the deep, up to him, then on towards the camera
const fishPath = (() => {
  const keys = [
    { t: 1.0, p: new THREE.Vector3(26, -26, -48) },
    { t: 3.0, p: new THREE.Vector3(9, -12.5, -26) }, // levels out at his depth, so it arrives face-on
    { t: T_SWALLOW, p: jonahAt(T_SWALLOW).add(new THREE.Vector3(-0.4, -0.3, 1.2)) },
    { t: 6.2, p: cameraAt(6.2).pos.add(new THREE.Vector3(0.1, -0.2, 0.6)) },
  ];
  const curve = new THREE.CatmullRomCurve3(
    [keys[0].p.clone().add(new THREE.Vector3(12, -8, -10)), ...keys.map((k) => k.p), keys[3].p.clone().add(new THREE.Vector3(0, 0, 6))],
    false,
    "centripetal",
  );
  const n = keys.length + 1;
  // time -> curve parameter (each key at its own control point)
  return (t: number) => {
    const i = interpolate(t, keys.map((k) => k.t), keys.map((_, k) => k + 1), clamp);
    const u = i / n;
    return { p: curve.getPoint(u), dir: curve.getTangent(u) };
  };
})();

const Rig: React.FC<{ time: number }> = ({ time }) => {
  const camera = useThree((s) => s.camera);
  const c = cameraAt(time);
  useLayoutEffect(() => {
    camera.position.copy(c.pos);
    camera.lookAt(c.look);
    camera.updateMatrixWorld();
  });
  return null;
};

const BUBBLE_TRAIL = [0.9, 1.6, 2.4, 3.2, 4.0].map((t, i) => ({ t, at: jonahAt(t).toArray() as [number, number, number], seed: 30 + i }));
const PLUNGE_AT = jonahAt(T_PLUNGE + 0.08).toArray() as [number, number, number];

const Scene: React.FC<{ time: number }> = ({ time }) => {
  const cam = cameraAt(time).pos;
  const fish = fishPath(time);
  const jaw = interpolate(time, [3.4, 4.5], [0, 1.2], { ...clamp, easing: ease });
  const shown = time >= T_PLUNGE && time < T_SWALLOW + 0.12;
  return (
    <>
      <Rig time={time} />
      <fogExp2 attach="fog" args={[FOG_COLOR, FOG_DENSITY]} />
      <Backdrop center={cam} />
      <SurfaceFromBelow time={time} center={[Math.round(cam.x / 4) * 4, Math.round(cam.z / 4) * 4]} />
      <LightShafts time={time} camera={cam} strength={1} />
      <Particles time={time} camera={cam} />
      <Bubbles time={time} camera={cam} at={PLUNGE_AT} birth={T_PLUNGE} count={520} spread={1.4} seed={3} />
      {BUBBLE_TRAIL.map((b) => (
        <Bubbles key={b.seed} time={time} camera={cam} at={b.at} birth={b.t} count={50} spread={0.5} seed={b.seed} />
      ))}
      {shown ? <Jonah time={time} position={jonahAt(time)} tumble={time - T_PLUNGE} /> : null}
      <Fish time={time} jaw={jaw} position={fish.p} direction={fish.dir} />
      {/* light from the storm above, scattered by the water */}
      <hemisphereLight args={["#5fb0bf", "#02090b", 1.6]} />
      <directionalLight position={[-18, 100, -8]} intensity={2.6} color="#a8dce6" />
      <ambientLight intensity={0.15} color="#2a6a75" />
    </>
  );
};

const Grain: React.FC<{ frame: number }> = ({ frame }) => (
  <svg width="100%" height="100%" style={{ position: "absolute", inset: 0, mixBlendMode: "overlay", opacity: 0.2 }}>
    <filter id="grain">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={frame} stitchTiles="stitch" />
      <feColorMatrix type="saturate" values="0" />
    </filter>
    <rect width="100%" height="100%" filter="url(#grain)" />
  </svg>
);

// Sound, as heard underwater: the storm above muffled to a roar, his plunge and the bubbles, the
// fish's deep rumble growing as it rises, and the gulp.
const DeepSound: React.FC<{ fps: number }> = ({ fps }) => {
  const at = (s: number) => Math.round(s * fps);
  return (
    <>
      <Audio src={staticFile("audio/deep-ambience.wav")} volume={(f) => 0.85 * interpolate(f, [at(5.2), at(6.1)], [1, 0.25], clamp)} />
      <Sequence from={at(T_PLUNGE)} layout="none">
        <Audio src={staticFile("audio/deep-plunge.wav")} volume={0.9} />
      </Sequence>
      {[T_PLUNGE + 0.1, 1.0, 1.8, 2.7].map((t) => (
        <Sequence key={t} from={at(t)} layout="none">
          <Audio src={staticFile("audio/deep-bubbles.wav")} volume={t < 0.5 ? 0.6 : 0.35} />
        </Sequence>
      ))}
      <Sequence from={at(1.8)} layout="none">
        <Audio src={staticFile("audio/deep-rumble.wav")} volume={(f) => interpolate(f, [0, at(3)], [0, 1], clamp)} />
      </Sequence>
      <Sequence from={at(T_SWALLOW - 0.05)} layout="none">
        <Audio src={staticFile("audio/deep-gulp.wav")} volume={0.9} />
      </Sequence>
    </>
  );
};

export const FishTest: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const time = frame / fps;
  // inside the fish: the frame goes black as the mouth closes over the camera
  const dist = cameraAt(time).pos.distanceTo(fishPath(time).p);
  const dark = time > T_SWALLOW ? interpolate(dist, [1.5, 7], [1, 0], clamp) : 0;
  return (
    <AbsoluteFill style={{ background: "#02090b" }}>
      <DeepSound fps={fps} />
      <ThreeCanvas
        width={width}
        height={height}
        camera={{ fov: 58, near: 0.05, far: 2000, position: [0, -4.5, 5.5] }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.1 }}
        style={{ filter: "contrast(1.06) saturate(0.9)" }}
      >
        <Scene time={time} />
      </ThreeCanvas>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 40%, transparent 40%, rgba(0,6,8,0.75) 100%)" }} />
      <Grain frame={frame} />
      <AbsoluteFill style={{ background: "#000", opacity: dark }} />
    </AbsoluteFill>
  );
};
