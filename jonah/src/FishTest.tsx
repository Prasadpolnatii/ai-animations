import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import React, { useLayoutEffect } from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Easing, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { Backdrop, Bubbles, FOG_COLOR, FOG_DENSITY, LightShafts, Particles, SurfaceFromBelow } from "./deep/Water";
import { Fish } from "./deep/Fish";
import { Jonah } from "./deep/Jonah";
import { UW } from "./deep/underwater";
import { FISH_SHOT_PLUNGE, FISH_SHOT_SWALLOW } from "./timeline";

// Test shot (Jonah 1:15-17): under the storm. Jonah plunges in and sinks; out of the dark deep a
// great fish rises, opens its jaws, swallows him and comes on until the camera is inside: black.

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.45, 0, 0.25, 1);

// timings shared with the video's timeline (it cuts this shot in)
const T_PLUNGE = FISH_SHOT_PLUNGE; // s: he hits the water
const T_SWALLOW = FISH_SHOT_SWALLOW; // s: the mouth reaches him

// Falling in fast, slowed by the water to a steady sink, drifting a little
const V0 = 6;
const VT = 1.0;
const TAU = 0.45;
const jonahAt = (t: number) => {
  const dt = Math.max(0, t - T_PLUNGE);
  const fall = VT * dt + (V0 - VT) * TAU * (1 - Math.exp(-dt / TAU));
  return new THREE.Vector3(0.1 * dt, 0.3 - fall, -0.12 * dt);
};
const sinkSpeed = (t: number) => (t < T_PLUNGE ? 0 : VT + (V0 - VT) * Math.exp(-(t - T_PLUNGE) / TAU));

// Close on him: his entry seen from below, then down with him at ~4 m, then back and lower to show
// what is coming up out of the deep beneath him.
const cameraAt = (t: number) => {
  const j = jonahAt(t);
  const entryPos = new THREE.Vector3(1.0, -2.2, 4.0);
  const entryLook = new THREE.Vector3(0.1, -0.5, 0);
  const off = new THREE.Vector3(
    interpolate(t, [1.0, 3.2, 4.9], [0.9, 0.9, 2.3], { ...clamp, easing: ease }),
    interpolate(t, [1.0, 3.2, 4.9], [-0.2, -0.2, -1.1], { ...clamp, easing: ease }),
    interpolate(t, [1.0, 3.2, 4.9], [3.4, 3.4, 6.2], { ...clamp, easing: ease }),
  );
  const followPos = j.clone().add(off);
  const followLook = j.clone().add(new THREE.Vector3(0, interpolate(t, [3.2, 4.6], [0.2, -1.0], { ...clamp, easing: ease }), 0));
  const w = interpolate(t, [0.7, 1.5], [0, 1], { ...clamp, easing: ease });
  return { pos: entryPos.lerp(followPos, w), look: entryLook.lerp(followLook, w) };
};

// The fish's snout: up out of the deep from below and behind him, to him, then on into the camera
const fishPath = (() => {
  const J = jonahAt(T_SWALLOW);
  const keys = [
    { t: 1.3, p: J.clone().add(new THREE.Vector3(-13, -22, -18)) },
    { t: 3.3, p: J.clone().add(new THREE.Vector3(-5.5, -8.5, -7.5)) },
    { t: T_SWALLOW, p: J.clone().add(new THREE.Vector3(0.6, 0.5, 1.3)) },
    { t: 6.2, p: cameraAt(6.2).pos.add(new THREE.Vector3(0.1, -0.3, 0.6)) },
  ];
  const curve = new THREE.CatmullRomCurve3(
    [keys[0].p.clone().add(new THREE.Vector3(-6, -10, -8)), ...keys.map((k) => k.p), keys[3].p.clone().add(new THREE.Vector3(1, 1, 6))],
    false,
    "centripetal",
  );
  const n = keys.length + 1;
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

// his breath escaping in bursts from his mouth as he sinks
const BUBBLE_TRAIL = [0.8, 1.4, 2.0, 2.7, 3.4, 4.1].map((t, i) => ({
  t,
  at: jonahAt(t).add(new THREE.Vector3(0, 0.85, 0)).toArray() as [number, number, number],
  seed: 30 + i,
}));
const PLUNGE_AT = jonahAt(T_PLUNGE + 0.08).toArray() as [number, number, number];

const Scene: React.FC<{ time: number }> = ({ time }) => {
  UW.uTime.value = time;
  const cam = cameraAt(time).pos;
  const fish = fishPath(time);
  const jaw = interpolate(time, [3.5, 4.55], [0, 1.25], { ...clamp, easing: ease });
  const shown = time >= T_PLUNGE && time < T_SWALLOW + 0.1;
  return (
    <>
      <Rig time={time} />
      <fogExp2 attach="fog" args={[FOG_COLOR, FOG_DENSITY]} />
      <Backdrop center={cam} />
      <SurfaceFromBelow time={time} center={[Math.round(cam.x / 4) * 4, Math.round(cam.z / 4) * 4]} />
      <LightShafts time={time} camera={cam} strength={1} />
      <Particles time={time} camera={cam} />
      <Bubbles time={time} camera={cam} at={PLUNGE_AT} birth={T_PLUNGE} count={620} spread={1.3} seed={3} />
      {BUBBLE_TRAIL.map((b) => (
        <Bubbles key={b.seed} time={time} camera={cam} at={b.at} birth={b.t} count={36} spread={0.18} seed={b.seed} />
      ))}
      {shown ? <Jonah time={time} since={time - T_PLUNGE} pose={{ position: jonahAt(time), sinkSpeed: sinkSpeed(time) }} /> : null}
      <Fish time={time} jaw={jaw} position={fish.p} direction={fish.dir} />
      {/* light: the sun from above through the water, and the water's own scattered glow all round */}
      <hemisphereLight args={["#78c6d0", "#0a2a30", 1.9]} />
      <directionalLight position={[-12, 100, 6]} intensity={2.4} color="#b4e2ea" />
      <directionalLight position={[cam.x * 2, cam.y + 4, cam.z * 2 + 10]} intensity={0.75} color="#4f9fa8" />
      <ambientLight intensity={0.25} color="#2f7680" />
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
const DeepSound: React.FC<{ fps: number; gain: number }> = ({ fps, gain }) => {
  const at = (s: number) => Math.round(s * fps);
  return (
    <>
      <Audio src={staticFile("audio/deep-ambience.wav")} volume={(f) => gain * 0.45 * interpolate(f, [0, 6, at(5.2), at(6.1)], [0, 1, 1, 0.25], clamp)} />
      <Sequence from={at(T_PLUNGE)} layout="none">
        <Audio src={staticFile("audio/deep-plunge.wav")} volume={0.9 * gain} />
      </Sequence>
      {[T_PLUNGE + 0.1, 1.0, 1.8, 2.7].map((t) => (
        <Sequence key={t} from={at(t)} layout="none">
          <Audio src={staticFile("audio/deep-bubbles.wav")} volume={(t < 0.5 ? 0.6 : 0.35) * gain} />
        </Sequence>
      ))}
      <Sequence from={at(1.8)} layout="none">
        <Audio src={staticFile("audio/deep-rumble.wav")} volume={(f) => gain * interpolate(f, [0, at(3)], [0, 1], clamp)} />
      </Sequence>
      <Sequence from={at(T_SWALLOW - 0.05)} layout="none">
        <Audio src={staticFile("audio/deep-gulp.wav")} volume={0.9 * gain} />
      </Sequence>
    </>
  );
};

// The underwater shot (Jonah 1:15-17), also cut into the video; `gain` scales its sound.
export const FishShot: React.FC<{ gain?: number }> = ({ gain = 1 }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const time = frame / fps;
  // inside the fish: the frame goes black as the mouth closes over the camera
  const dist = cameraAt(time).pos.distanceTo(fishPath(time).p);
  const dark = time > T_SWALLOW ? interpolate(dist, [1.5, 7], [1, 0], clamp) : 0;
  return (
    <AbsoluteFill style={{ background: "#02090b" }}>
      <DeepSound fps={fps} gain={gain} />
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

export const FishTest: React.FC = () => <FishShot />;
