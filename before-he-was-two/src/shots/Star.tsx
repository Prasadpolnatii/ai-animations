import React, { useMemo } from "react";
import * as THREE from "three";
import { BethlehemStar, Lantern, Shot3D, Sky, Terrain, ease, fbm, lerp, rng } from "../three/kit";

// Cold open: the hills of Judea at night, Bethlehem on its ridge with lamplit windows, and a star
// brightening above it. Camera rises slowly out of the valley.

// terraced limestone hills: broad fbm, a sharper ridged layer, and Bethlehem's ridge at z = -300
export const hills = (x: number, z: number) => {
  const broad = fbm(x / 210, z / 210, 3, 6) * 110 - 48;
  const n = fbm(x / 60, z / 60, 9, 4);
  const ridged = (1 - Math.abs(2 * n - 1)) ** 2 * 14;
  const terrace = Math.sin((broad + ridged) / 3.2) * 0.9; // faint terraces
  const ridge = 52 * Math.exp(-(((z + 300) / 110) ** 2)) * Math.exp(-((x / 480) ** 2));
  return broad + ridged + terrace + ridge;
};

const Village: React.FC<{ t: number }> = ({ t }) => {
  const parts = useMemo(() => {
    const r = rng(7);
    const stone = new THREE.MeshStandardMaterial({ color: "#6f6a5e", roughness: 1 });
    const lit = new THREE.MeshStandardMaterial({ color: "#000000", emissive: "#ffb35c", emissiveIntensity: 2.2, toneMapped: false });
    const houses = Array.from({ length: 70 }, () => {
      const x = (r() - 0.5) * 260;
      const z = -300 + (r() - 0.5) * 90;
      return { x, z, y: hills(x, z), w: 9 + r() * 10, h: 6 + r() * 7, d: 9 + r() * 9, rot: r() * 0.6, lit: r() > 0.4 };
    });
    return { stone, lit, houses };
  }, []);
  return (
    <>
      {parts.houses.map((h, i) => (
        <group key={i} position={[h.x, h.y + h.h / 2 - 1, h.z]} rotation={[0, h.rot, 0]}>
          <mesh material={parts.stone}>
            <boxGeometry args={[h.w, h.h, h.d]} />
          </mesh>
          {h.lit ? (
            <mesh material={parts.lit} position={[0, -h.h * 0.12, h.d / 2 + 0.05]}>
              <planeGeometry args={[1.8, 2.4]} />
            </mesh>
          ) : null}
        </group>
      ))}
      {[
        [-50, -280],
        [60, -310],
        [5, -330],
      ].map(([x, z], i) => (
        <group key={i} position={[x, hills(x, z) + 8, z]}>
          <Lantern t={t} seed={i * 3 + 1} power={1400} halo={20} />
        </group>
      ))}
    </>
  );
};

// olive trees on the slopes, for scale
const Olives: React.FC = () => {
  const { geo, mat, items } = useMemo(() => {
    const r = rng(21);
    const items = Array.from({ length: 150 }, () => {
      const x = (r() - 0.5) * 700;
      const z = -40 - r() * 260;
      return { x, z, y: hills(x, z), s: 1.5 + r() * 1.4, sy: 0.75 + r() * 0.35 };
    });
    return { geo: new THREE.IcosahedronGeometry(1, 1), mat: new THREE.MeshStandardMaterial({ color: "#2a3a30", roughness: 1, flatShading: true }), items };
  }, []);
  return (
    <>
      {items.map((o, i) => (
        <mesh key={i} geometry={geo} material={mat} position={[o.x, o.y + o.s * o.sy * 0.8, o.z]} scale={[o.s, o.s * o.sy, o.s]} />
      ))}
    </>
  );
};

export const StarShot: React.FC = () => (
  <Shot3D
    exposure={1.25}
    filter="contrast(1.06) saturate(0.9)"
    camera={(t, wide) => {
      const k = ease(t / 11);
      return { pos: [0, lerp(34, 62, k), lerp(250, 170, k)], look: [0, wide ? 58 : 150, -480] };
    }}
    scene={(t) => (
      <>
        <Sky top="#030817" horizon="#2c3f6e" bottom="#070a12" glowDir={[-0.55, 0.12, -1]} glowColor="#5a6fa8" glowSize={0.75} stars={1} twinkleTime={t} />
        <fog attach="fog" args={["#141f3c", 520, 2300]} />
        <Terrain
          size={2400}
          seg={200}
          height={hills}
          color={(h, x, z) => {
            const k = Math.min(1, Math.max(0, (h + 48) / 130));
            const v = 0.75 + 0.5 * fbm(x / 25, z / 25, 31, 3);
            return [(0.08 + 0.16 * k) * v, (0.08 + 0.16 * k) * v, (0.1 + 0.19 * k) * v];
          }}
        />
        <Olives />
        <Village t={t} />
        <group position={[0, 250, -700]}>
          <BethlehemStar size={190} brightness={0.25 + 0.75 * ease(t / 3.5)} spin={t * 0.03} />
        </group>
        <hemisphereLight args={["#5a6fa8", "#05060a", 0.55]} />
        <directionalLight position={[-500, 260, -300]} intensity={1.6} color="#9fb4e6" />
        <directionalLight position={[0, 300, -900]} intensity={0.5 * ease(t / 3.5)} color="#dfe6ff" />
      </>
    )}
  />
);
