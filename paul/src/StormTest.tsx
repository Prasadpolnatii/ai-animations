import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import React, { useLayoutEffect } from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { Lightning } from "./storm/Lightning";
import { Ocean, Sky } from "./storm/Ocean";
import { Rain } from "./storm/Rain";
import { LANTERNS, Ship, flicker, shipPose } from "./storm/Ship";
import { Spray } from "./storm/Spray";
import { STRIKES, activeStrike, flashAt } from "./storm/lightning";
import { waveHeight } from "./storm/waves";

// The storm (Acts 27:14-20): the Alexandrian grain ship, 276 aboard, in a gale with no sun or stars.
// Everything is code: sea, sky, ship, rain, lightning. Camera: low over the water, riding the
// swell, slowly pushing in on the ship over ~8 s.

const SHIP: [number, number] = [4, -54];
const HEADING = 0.5; // bow towards the left of frame, quartering the swell

const cameraAt = (time: number) => {
  const z = interpolate(time, [0, 8.5], [14, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const x = -4 + time * 0.35;
  const swell = waveHeight(x, z, time);
  // a hand-held feel: small, smooth, deterministic shake
  const sx = 0.06 * Math.sin(time * 3.1) + 0.04 * Math.sin(time * 5.3 + 1);
  const sy = 0.05 * Math.sin(time * 2.7 + 2) + 0.03 * Math.sin(time * 6.1);
  return {
    pos: new THREE.Vector3(x + sx, 4.4 + swell * 0.55 + sy, z),
    look: new THREE.Vector3(SHIP[0] - 1, 8.5 + swell * 0.25, SHIP[1]),
    roll: 0.035 * Math.sin(time * 0.9) + 0.02 * Math.sin(time * 1.7),
  };
};

const CameraRig: React.FC<{ time: number }> = ({ time }) => {
  const camera = useThree((s) => s.camera);
  const c = cameraAt(time);
  useLayoutEffect(() => {
    camera.position.copy(c.pos);
    camera.up.set(Math.sin(c.roll), Math.cos(c.roll), 0);
    camera.lookAt(c.look);
    camera.updateMatrixWorld();
  });
  return null;
};

const Scene: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => {
  const time = frame / fps;
  const flash = flashAt(frame);
  const strike = activeStrike(frame);
  const cam = cameraAt(time).pos;
  const pose = shipPose(time, SHIP, HEADING);
  // the lanterns, in the world (for their glints on the water)
  const lamps = LANTERNS.map((l) => ({ pos: new THREE.Vector3(...l.at).applyMatrix4(pose.matrix), intensity: (l.power / 110) * flicker(time, l.seed) }));
  const flashDir = new THREE.Vector3(strike.at[0] - cam.x, strike.top * 0.6, strike.at[2] - cam.z).normalize();
  return (
    <>
      <CameraRig time={time} />
      <Sky time={time} flash={flash} flashDir={flashDir} center={[cam.x, 0, cam.z]} />
      <Ocean
        time={time}
        flash={flash}
        flashDir={flashDir}
        center={[Math.round(cam.x / 4) * 4, Math.round(cam.z / 4) * 4]}
        ship={{ x: SHIP[0], z: SHIP[1], heading: HEADING, lamps }}
      />
      <Ship time={time} position={SHIP} heading={HEADING} pose={pose}>
        <Spray time={time} flash={flash} plunge={pose.plunge} />
      </Ship>
      <Lightning frame={frame} camera={cam} />
      <Rain time={time} flash={flash} camera={cam} wind={0.35} />
      {/* storm light: dim cold sky fill, faint low key, lightning as a hard white key */}
      <hemisphereLight args={["#7f8fa3", "#0c1418", 3.0]} />
      {/* overcast key from the camera side, so the hull and sail read */}
      <directionalLight position={[-40, 35, 50]} intensity={2.4} color="#b8c6d6" />
      <directionalLight position={[-30, 25, -60]} intensity={0.8} color="#9fb3c8" />
      <directionalLight position={[flashDir.x * 100, flashDir.y * 100, flashDir.z * 100]} intensity={7 * flash} color="#dfe6ff" />
      <directionalLight position={[10, 40, 60]} intensity={2.2 * flash} color="#dfe6ff" />
    </>
  );
};

// Film grain that changes every frame (deterministic per frame)
const Grain: React.FC<{ frame: number }> = ({ frame }) => (
  <svg width="100%" height="100%" style={{ position: "absolute", inset: 0, mixBlendMode: "overlay", opacity: 0.22 }}>
    <filter id="grain">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={frame} stitchTiles="stitch" />
      <feColorMatrix type="saturate" values="0" />
    </filter>
    <rect width="100%" height="100%" filter="url(#grain)" />
  </svg>
);

// Storm sound (made with earshot): rain on the sea, a gale, heavy water, a distant roll, and each
// strike's thunder arriving just after its flash (light outruns sound).
const THUNDER_DELAY = [14, 9, 12, 8]; // frames after each strike
const StormSound: React.FC<{ frames: number; gain: number }> = ({ frames, gain }) => {
  const out = (f: number) =>
    gain * interpolate(f, [0, 6, frames - 12, frames], [0.6, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <>
      <Audio src={staticFile("audio/rain.wav")} volume={(f) => 0.9 * out(f)} />
      <Audio src={staticFile("audio/wind.wav")} volume={(f) => 0.55 * out(f)} />
      <Audio src={staticFile("audio/waves.wav")} volume={(f) => 0.45 * out(f)} />
      <Audio src={staticFile("audio/thunder-roll.wav")} volume={(f) => 0.3 * out(f)} />
      {STRIKES.map((s, i) => (
        <Sequence key={s.seed} from={s.frame + THUNDER_DELAY[i]} layout="none">
          <Audio src={staticFile(`audio/thunder-${(i % 2) + 1}.wav`)} volume={(f) => (i === 0 ? 0.6 : 0.8) * out(f + s.frame + THUNDER_DELAY[i])} />
        </Sequence>
      ))}
    </>
  );
};

// The storm at sea, as a shot: also used inside the video for the storm climax, with its sound
// scaled under the narration (`gain`).
export const StormShot: React.FC<{ gain?: number }> = ({ gain = 1 }) => {
  const frame = useCurrentFrame();
  const { width, height, fps, durationInFrames } = useVideoConfig();
  const flash = flashAt(frame);
  return (
    <AbsoluteFill style={{ background: "#05070a" }}>
      <StormSound frames={durationInFrames} gain={gain} />
      <ThreeCanvas
        width={width}
        height={height}
        camera={{ fov: width > height ? 30 : 55, near: 0.1, far: 4000, position: [0, 3.4, 12] }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.15 }}
        style={{ filter: "contrast(1.08) saturate(0.82)" }}
      >
        <Scene frame={frame} fps={fps} />
      </ThreeCanvas>
      {/* lightning lifts the whole frame for an instant */}
      <AbsoluteFill style={{ background: "#cfd8ff", opacity: flash * 0.05, mixBlendMode: "screen" }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, transparent 45%, rgba(0,0,0,0.65) 100%)" }} />
      <Grain frame={frame} />
    </AbsoluteFill>
  );
};

export const StormTest: React.FC = () => <StormShot />;
