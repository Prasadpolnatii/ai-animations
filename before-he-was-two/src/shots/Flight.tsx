import React from "react";
import { Donkey, Lantern, Person, Shot3D, Sky, Terrain, ease, fbm, lerp } from "../three/kit";

// Matthew 2:14: they left by night. A moonlit desert road, stars, and one lantern far off,
// moving away. Camera low on the road behind them, drifting forward.
const desert = (x: number, z: number) => fbm(x / 140, z / 140, 22, 5) * 34 - 12 + Math.abs(x) * 0.02;
const roadX = (z: number) => 6 * Math.sin(z / 90);

export const FlightShot: React.FC = () => (
  <Shot3D
    exposure={1.25}
    filter="contrast(1.06) saturate(0.85)"
    camera={(t, wide) => {
      const z = lerp(40, 33, ease(t / 10));
      return { pos: [roadX(z) - 6, desert(roadX(z), z) + 2.4, z], look: [roadX(8), desert(roadX(8), 8) + (wide ? 1.8 : 3), 6] };
    }}
    scene={(t) => {
      const z = 18 - t * 1.1; // walking away from the camera
      const at = (zz: number, dx = 0): [number, number, number] => [roadX(zz) + dx, desert(roadX(zz) + dx, zz), zz];
      return (
        <>
          <Sky top="#030716" horizon="#1d2a4c" bottom="#05070c" glowDir={[0.55, 0.32, -1]} glowColor="#c8d4ff" glowSize={0.35} disc={1} stars={1} twinkleTime={t} />
          <fog attach="fog" args={["#0f1830", 120, 1100]} />
          <Terrain
            size={1400}
            seg={220}
            height={(x, zz) => {
              const d = Math.abs(x - roadX(zz));
              const flat = Math.exp(-((d / 5) ** 2));
              return desert(x, zz) * (1 - flat) + desert(roadX(zz), zz) * flat;
            }}
            color={(h, x, zz) => {
              const road = Math.exp(-(((x - roadX(zz)) / 2.4) ** 2));
              const v = 0.85 + 0.3 * fbm(x / 6, zz / 6, 3, 3);
              return [(0.12 + 0.08 * road) * v, (0.12 + 0.07 * road) * v, (0.16 + 0.05 * road) * v];
            }}
          />
          <group position={at(z, 0.8)}>
            <Person t={t} walk={1} staff />
            <group position={[0.35, 1.15, 0.15]}>
              <Lantern t={t} power={30} halo={1.8} />
            </group>
          </group>
          <group position={at(z + 2.2, -0.2)} rotation={[0, Math.PI / 2, 0]}>
            <Donkey t={t} walk={1} />
          </group>
          <group position={at(z + 2.6, -1.3)}>
            <Person t={t} walk={1} veil scale={0.95} seed={1.1} />
          </group>
          <hemisphereLight args={["#5a6ea8", "#05060a", 0.45]} />
          <directionalLight position={[300, 200, -500]} intensity={1.1} color="#b8c8ff" />
        </>
      );
    }}
  />
);
