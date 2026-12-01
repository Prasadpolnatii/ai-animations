import React, { useMemo } from "react";
import * as THREE from "three";
import { useVideoConfig } from "remotion";
import { Glow, Lantern, PinLabel, SHOT_LEAD_FRAMES, Shot3D, Sky, Terrain, ease, fbm, flicker, lerp, rng, stoneTexture, toScreen } from "../three/kit";
import type { Cam } from "../three/kit";
import { markOffset } from "../timeline";

// Matthew 2:3-8: Herod. His fortress palace, the Herodium (an artificial cone-shaped hill with a
// round fortress on top), about 5 km from Bethlehem, whose lights glow on the far ridge.
// Bethlehem sits on its own ridge, to the left of the fortress as seen from the camera
const BX = -2400;
const BZ = -1900;
const ground = (x: number, z: number) =>
  fbm(x / 400, z / 400, 14, 5) * 60 - 30 + 190 * Math.exp(-((x - BX) ** 2 + (z - BZ) ** 2) / 700 ** 2);
const BETHLEHEM: [number, number, number] = [BX, ground(BX, BZ) + 4, BZ];
const cam = (t: number, wide: boolean): Cam => {
  const a = lerp(0.5, 0.68, ease(t / 11));
  const r = wide ? 440 : 340;
  return { pos: [Math.sin(a) * r, wide ? 40 : 30, Math.cos(a) * r], look: [-90, wide ? 88 : 112, -70] };
};

const Fortress: React.FC<{ t: number }> = ({ t }) => {
  const m = useMemo(() => {
    const tex = stoneTexture(11, 140);
    tex.repeat.set(8, 2);
    const stone = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, side: THREE.DoubleSide });
    const earth = new THREE.MeshStandardMaterial({ color: "#7a6650", roughness: 1 });
    const fire = new THREE.MeshStandardMaterial({ color: "#000", emissive: "#ffa040", emissiveIntensity: 3, toneMapped: false });
    // the mound: a lathe profile, steep near the top
    const prof = [new THREE.Vector2(0, 84), new THREE.Vector2(40, 84), new THREE.Vector2(46, 78), new THREE.Vector2(90, 40), new THREE.Vector2(150, 2), new THREE.Vector2(190, -8)];
    const mound = new THREE.LatheGeometry(prof, 72);
    const r = rng(3);
    const torches = Array.from({ length: 14 }, (_, i) => ((i + r() * 0.3) / 14) * Math.PI * 2);
    return { stone, earth, fire, mound, torches };
  }, []);
  return (
    <group>
      <mesh geometry={m.mound} material={m.earth} />
      {[42, 33].map((rad, i) => (
        <mesh key={rad} material={m.stone} position={[0, 84 + (i ? 9 : 7), 0]}>
          <cylinderGeometry args={[rad, rad, i ? 18 : 14, 64, 1, true]} />
        </mesh>
      ))}
      {[0.4, 2.3, 4.2].map((a) => (
        <mesh key={a} material={m.stone} position={[Math.cos(a) * 42, 93, Math.sin(a) * 42]}>
          <cylinderGeometry args={[6, 6, 22, 20]} />
        </mesh>
      ))}
      {/* the great round tower on the east */}
      <mesh material={m.stone} position={[44, 100, 6]}>
        <cylinderGeometry args={[10, 10, 36, 28]} />
      </mesh>
      {m.torches.map((a, i) => (
        <mesh key={i} material={m.fire} position={[Math.cos(a) * 43, 100 + 0.5 * flicker(t, i), Math.sin(a) * 43]} scale={0.9 + 0.2 * flicker(t, i + 3)}>
          <sphereGeometry args={[1.1, 8, 6]} />
        </mesh>
      ))}
      {[0.9, 3.4].map((a, i) => (
        <group key={a} position={[Math.cos(a) * 44, 104, Math.sin(a) * 44]}>
          <Lantern t={t} seed={i + 2} power={2600} halo={16} />
        </group>
      ))}
    </group>
  );
};

const Town: React.FC = () => {
  const dots = useMemo(() => {
    const r = rng(8);
    return Array.from({ length: 46 }, () => {
      const x = BX + (r() - 0.5) * 420;
      const z = BZ + (r() - 0.5) * 160;
      return { p: [x, ground(x, z) - 6 + 5, z] as [number, number, number], s: 30 + r() * 26 };
    });
  }, []);
  return (
    <>
      {dots.map((d, i) => (
        <Glow key={i} position={d.p} size={d.s} />
      ))}
      <Glow position={[BX, BETHLEHEM[1] + 20, BZ]} size={900} inner="rgba(255,190,120,0.35)" outer="rgba(255,150,80,0)" />
    </>
  );
};

export const HerodiumShot: React.FC = () => {
  const { width, height } = useVideoConfig();
  const at5km = (SHOT_LEAD_FRAMES + markOffset("b08", "his", 4.3)) / 30;
  return (
    <Shot3D
      exposure={1.25}
      filter="contrast(1.06) saturate(0.95)"
      camera={(t, wide) => cam(t, wide)}
      scene={(t) => (
        <>
          <Sky top="#040a1c" horizon="#23345e" bottom="#05070c" glowDir={[-0.3, 0.5, -0.94]} glowColor="#b9c6ff" glowSize={0.3} disc={1} stars={1} twinkleTime={t} />
          <fog attach="fog" args={["#0e1630", 700, 5200]} />
          <Terrain size={7000} seg={200} height={ground} position={[0, -6, 0]} color={(h) => [0.022 + 0.00008 * h, 0.022 + 0.00007 * h, 0.03]} />
          <Fortress t={t} />
          <Town />
          <hemisphereLight args={["#5a6ea8", "#0a0c14", 0.6]} />
          <directionalLight position={[-300, 500, -940]} intensity={1.6} color="#c4d0ff" />
          <directionalLight position={[500, 120, 600]} intensity={0.35} color="#8090c0" />
        </>
      )}
      overlay={(t, wide) => {
        const p = toScreen(cam(t, wide), wide, width / height, BETHLEHEM);
        return <PinLabel x={p.x} y={p.y} text="Bethlehem · 5 km" t={t} at={at5km} dy={-50} />;
      }}
    />
  );
};
