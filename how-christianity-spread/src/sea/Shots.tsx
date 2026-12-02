import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import React, { useLayoutEffect } from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { SailingShip, STERN_LANTERN, flicker, shipPose } from "./Caravel";
import { Mood, Ocean, Sky } from "./Ocean";
import { Spray } from "./Spray";
import { setSeaScale } from "./waves";

// The two ocean shots (SHOTS.md, shots 10 and 11), built in code from Jonah's storm sea:
// - "atlantic": a Portuguese caravel under full sail at sunrise on a long Atlantic swell (S26-S27).
// - "crossing": the Atlantic slave trade, told with restraint: a dark square-rigged ship passing at
//   night, one lantern at its stern, no figures (S29).

type Cam = { pos: THREE.Vector3; look: THREE.Vector3; roll: number };
type ShotSpec = {
  mood: Mood;
  sea: number; // the swell, relative to Jonah's gale
  sun: THREE.Vector3; // the sun (sunrise) or the moon (night)
  rig: "caravel" | "square";
  dark: boolean;
  lantern: boolean;
  spray: number;
  exposure: number;
  ship: (t: number) => { x: number; z: number; heading: number };
  camera: (t: number, ship: { x: number; z: number }) => Cam;
  lights: (t: number) => React.ReactNode;
  grade: string;
};

const SPECS: Record<"atlantic" | "crossing", ShotSpec> = {
  atlantic: {
    mood: "sunrise",
    sea: 0.42,
    sun: new THREE.Vector3(-0.55, 0.07, -1).normalize(),
    rig: "caravel",
    dark: false,
    lantern: false,
    spray: 0.7,
    exposure: 0.95,
    // sailing west (-x) toward the low sun, about 3 m/s
    ship: (t) => ({ x: 20 - 3 * t, z: -38, heading: Math.PI - 0.25 }),
    // low over the swell on the ship's quarter, tracking with her and rising slowly
    camera: (t, sh) => {
      const a = interpolate(t, [0, 10], [0.0, 0.5]);
      const pos = new THREE.Vector3(sh.x + 30 - 14 * a, 2.6 + 2.4 * a + 0.25 * Math.sin(t * 0.8), sh.z + 30 - 6 * a);
      return { pos, look: new THREE.Vector3(sh.x - 4, 8, sh.z), roll: 0.012 * Math.sin(t * 0.7) };
    },
    lights: () => (
      <>
        <hemisphereLight args={["#ffd2a8", "#1a2430", 1.5]} />
        {/* the low sun behind the sails: a warm rim; a soft fill from the camera side */}
        <directionalLight position={[-55, 7, -100]} intensity={3.2} color="#ffc48a" />
        <directionalLight position={[60, 30, 60]} intensity={1.7} color="#b4c2d8" />
      </>
    ),
    grade: "contrast(1.05) saturate(1.05)",
  },
  crossing: {
    mood: "night",
    sea: 0.32,
    sun: new THREE.Vector3(0.15, 0.22, -1).normalize(),
    rig: "square",
    dark: true,
    lantern: true,
    spray: 0.25,
    exposure: 1.2,
    // passing slowly left to right across the frame, well out on the water
    ship: (t) => ({ x: -50 + 3.6 * t, z: -62, heading: 0 }),
    // still, low at the waterline, barely breathing with the swell
    camera: (t) => ({ pos: new THREE.Vector3(0, 2.2 + 0.12 * Math.sin(t * 0.6), 0), look: new THREE.Vector3(0, 5.5, -62), roll: 0.008 * Math.sin(t * 0.5) }),
    lights: () => (
      <>
        <hemisphereLight args={["#2a3550", "#020306", 0.35]} />
        {/* the veiled moon behind the ship: a cold rim on its edges */}
        <directionalLight position={[15, 22, -100]} intensity={0.55} color="#aab8d8" />
      </>
    ),
    grade: "contrast(1.08) saturate(0.85)",
  },
};

const CameraRig: React.FC<{ cam: Cam }> = ({ cam }) => {
  const camera = useThree((s) => s.camera);
  useLayoutEffect(() => {
    camera.position.copy(cam.pos);
    camera.up.set(Math.sin(cam.roll), Math.cos(cam.roll), 0);
    camera.lookAt(cam.look);
    camera.updateMatrixWorld();
  });
  return null;
};

const Scene: React.FC<{ spec: ShotSpec; time: number }> = ({ spec, time }) => {
  setSeaScale(spec.sea);
  const sh = spec.ship(time);
  const cam = spec.camera(time, sh);
  const pose = shipPose(time, [sh.x, sh.z], sh.heading);
  const lamps = spec.lantern
    ? [{ pos: new THREE.Vector3(...STERN_LANTERN).applyMatrix4(pose.matrix), intensity: 1.6 * flicker(time, 1.3) }]
    : [];
  return (
    <>
      <CameraRig cam={cam} />
      <Sky mood={spec.mood} time={time} sunDir={spec.sun} center={[cam.pos.x, 0, cam.pos.z]} />
      <Ocean
        mood={spec.mood}
        time={time}
        sea={spec.sea}
        sunDir={spec.sun}
        center={[Math.round(cam.pos.x / 4) * 4, Math.round(cam.pos.z / 4) * 4]}
        ship={{ x: sh.x, z: sh.z, heading: sh.heading, lamps }}
      />
      <SailingShip rig={spec.rig} time={time} position={[sh.x, sh.z]} heading={sh.heading} pose={pose} lantern={spec.lantern} dark={spec.dark}>
        {spec.spray > 0 ? <Spray time={time} flash={0} plunge={pose.plunge * spec.spray} /> : null}
      </SailingShip>
      {spec.lights(time)}
    </>
  );
};

const Grain: React.FC<{ frame: number; opacity: number }> = ({ frame, opacity }) => (
  <svg width="100%" height="100%" style={{ position: "absolute", inset: 0, mixBlendMode: "overlay", opacity }}>
    <filter id={`sea-grain-${frame % 7}`}>
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={frame} stitchTiles="stitch" />
      <feColorMatrix type="saturate" values="0" />
    </filter>
    <rect width="100%" height="100%" filter={`url(#sea-grain-${frame % 7})`} />
  </svg>
);

export const SeaShot: React.FC<{ shot: "atlantic" | "crossing" }> = ({ shot }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const spec = SPECS[shot];
  return (
    <AbsoluteFill style={{ background: "#05070a" }}>
      <ThreeCanvas
        width={width}
        height={height}
        camera={{ fov: 38, near: 0.1, far: 4000, position: [0, 3, 10] }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: spec.exposure }}
        style={{ filter: spec.grade }}
      >
        <Scene spec={spec} time={frame / fps + 2} />
      </ThreeCanvas>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 48%, transparent 45%, rgba(0,0,0,0.55) 100%)" }} />
      <Grain frame={frame} opacity={shot === "crossing" ? 0.22 : 0.16} />
    </AbsoluteFill>
  );
};

export const AtlanticShot: React.FC = () => <SeaShot shot="atlantic" />;
export const CrossingShot: React.FC = () => <SeaShot shot="crossing" />;
