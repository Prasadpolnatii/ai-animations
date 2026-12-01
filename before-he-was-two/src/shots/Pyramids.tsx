import React, { useMemo } from "react";
import * as THREE from "three";
import { Shot3D, Sky, Terrain, ease, fbm, lerp, rng } from "../three/kit";

// Egypt: the pyramids of Giza at sunrise beyond the Nile (built about 2560 BC, some 2,500 years
// old by then). Khufu, Khafre (a little of its limestone cap left), Menkaure, on the plateau above
// the river. The camera rises slowly on the near bank among palms.
const RIVER_Z = -330;
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const sand = (x: number, z: number) => {
  const dunes = fbm(x / 500, z / 500, 30, 5) * 22 - 4;
  const bank = smooth(70, 170, Math.abs(z - RIVER_Z)); // 0 in the river bed
  const plateau = 38 * smooth(-640, -820, z);
  return (dunes * bank - 6 * (1 - bank)) * (1 - 0.6 * smooth(-640, -820, z)) + plateau;
};

const Pyramid: React.FC<{ base: number; height: number; at: [number, number]; cap?: boolean; mats: Record<string, THREE.Material> }> = ({ base, height, at, cap, mats }) => (
  <group position={[at[0], sand(at[0], at[1]) - 2, at[1]]} rotation={[0, Math.PI / 4 + 0.12, 0]}>
    <mesh material={mats.stone} position={[0, height / 2, 0]}>
      <coneGeometry args={[base / Math.SQRT2, height, 4, 1]} />
    </mesh>
    {cap ? (
      <mesh material={mats.cap} position={[0, height * 0.9 + 0.3, 0]}>
        <coneGeometry args={[(base / Math.SQRT2) * 0.205, height * 0.205, 4, 1]} />
      </mesh>
    ) : null}
  </group>
);

const Palm: React.FC<{ x: number; z: number; h: number; lean: number; t: number; seed: number; mats: Record<string, THREE.Material> }> = ({ x, z, h, lean, t, seed, mats }) => (
  <group position={[x, sand(x, z) - 0.5, z]} rotation={[0, seed, lean]}>
    <mesh material={mats.trunk} position={[0, h / 2, 0]}>
      <cylinderGeometry args={[0.28, 0.5, h, 7]} />
    </mesh>
    {Array.from({ length: 13 }, (_, k) => {
      const a = (k / 13) * Math.PI * 2;
      const droop = -0.25 - 0.35 * ((k * 7) % 3) / 2 + 0.04 * Math.sin(t * 1.2 + k + seed);
      return (
        <group key={k} position={[0, h, 0]} rotation={[0, a, 0]}>
          <mesh material={mats.frond} position={[2.2, -0.1, 0]} rotation={[0, 0, droop]} scale={[4.4, 0.06, 0.75]}>
            <boxGeometry args={[1, 1, 1]} />
          </mesh>
        </group>
      );
    })}
  </group>
);

export const PyramidsShot: React.FC = () => {
  const mats = useMemo(
    () => ({
      stone: new THREE.MeshStandardMaterial({ color: "#c9a478", roughness: 0.95, flatShading: true }),
      cap: new THREE.MeshStandardMaterial({ color: "#efe2c6", roughness: 0.8, flatShading: true }),
      water: new THREE.MeshStandardMaterial({ color: "#c98a6a", roughness: 0.25, emissive: "#8a4a3a", emissiveIntensity: 0.35 }),
      trunk: new THREE.MeshStandardMaterial({ color: "#1a120c", roughness: 1 }),
      frond: new THREE.MeshStandardMaterial({ color: "#10160e", roughness: 1 }),
    }),
    [],
  );
  const palms = useMemo(() => {
    const r = rng(12);
    const near = [
      { x: -34, z: 70 },
      { x: -22, z: 92 },
      { x: 30, z: 80 },
    ];
    const far = Array.from({ length: 16 }, (_, i) => ({ x: -900 + i * 85 + (r() - 0.5) * 40, z: RIVER_Z - 150 - r() * 50 }));
    return [...near, ...far].map((p, i) => ({ ...p, h: (i < 3 ? 13 : 11) + r() * 6, lean: (r() - 0.5) * 0.22, seed: r() * 6 }));
  }, []);
  return (
    <Shot3D
      exposure={1.05}
      filter="contrast(1.08) saturate(1.1)"
      camera={(t, wide) => {
        const k = ease(t / 11);
        return { pos: [lerp(-8, 4, k), lerp(9, 22, k), 160], look: [-260, wide ? 52 : 70, -900] };
      }}
      scene={(t) => (
        <>
          <Sky top="#2f4a7a" horizon="#ffb27a" bottom="#5a3a2a" glowDir={[-0.42, 0.05, -1]} glowColor="#ffc27a" glowSize={0.75} disc={1} stars={0} twinkleTime={t} />
          <fog attach="fog" args={["#e8a679", 1400, 9000]} />
          <Terrain size={9000} seg={220} height={sand} color={(h) => [0.5 + 0.002 * h, 0.37 + 0.0016 * h, 0.24]} />
          <mesh material={mats.water} position={[0, -3, RIVER_Z]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[9000, 230]} />
          </mesh>
          <Pyramid base={230} height={146} at={[-260, -900]} mats={mats} />
          <Pyramid base={215} height={136} at={[-560, -1180]} cap mats={mats} />
          <Pyramid base={105} height={65} at={[-790, -1440]} mats={mats} />
          {palms.map((p, i) => (
            <Palm key={i} {...p} t={t} mats={mats} />
          ))}
          <hemisphereLight args={["#ffd0a0", "#4a3020", 0.75]} />
          {/* the low sun, ahead and to the left: lit edges, warm haze */}
          <directionalLight position={[-1600, 160, -3000]} intensity={2.2} color="#ffc08a" />
          <directionalLight position={[800, 300, 900]} intensity={0.45} color="#9ab0d8" />
        </>
      )}
    />
  );
};
