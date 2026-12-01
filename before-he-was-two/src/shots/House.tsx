import React, { useMemo } from "react";
import * as THREE from "three";
import { useVideoConfig } from "remotion";
import { Donkey, Lantern, PinLabel, SHOT_LEAD_FRAMES, Sheep, Shot3D, ease, lerp, stoneTexture, toScreen } from "../three/kit";
import type { Cam } from "../three/kit";
import { markOffset } from "../timeline";

// Luke 2:7: "no place in the katalyma" (the guest room, as in Luke 22:11). A cutaway of a Bethlehem
// house: the guest room upstairs is full; the family room; the animals kept at the lower level
// with a stone manger, where the baby is laid. No people shown.
const at = (line: string, word: string, fb: number) => (SHOT_LEAD_FRAMES + markOffset(line, word, fb)) / 30;
const T_FULL = at("b03", "lukes", 1.5);
const T_MANGER = at("b03", "house", 6.8);
// Wide: the whole house, drifting in. Vertical: the full guest room first, then down to the manger.
const cam = (t: number, wide: boolean): Cam => {
  if (wide) {
    const k = ease(t / 11);
    return { pos: [lerp(0.8, -0.2, k), lerp(6.4, 5.7, k), lerp(13.5, 11.8, k)], look: [lerp(0.2, -0.3, k), 2.7, -1.5] };
  }
  const k = ease((t - T_FULL - 0.6) / Math.max(1, T_MANGER - T_FULL - 0.4));
  return {
    pos: [lerp(2.3, -1.9, k), lerp(6.6, 2.9, k), lerp(8.2, 6.4, k) - 0.03 * t],
    look: [lerp(2.1, -2.3, k), lerp(4.0, 0.7, k), lerp(-1.8, -1.5, k)],
  };
};

const Building: React.FC<{ t: number }> = ({ t }) => {
  const m = useMemo(() => {
    const st = stoneTexture(5, 150);
    st.repeat.set(3, 2);
    const wall = new THREE.MeshStandardMaterial({ map: st, roughness: 0.95 });
    const floorTex = stoneTexture(9, 110);
    floorTex.repeat.set(4, 2);
    const floor = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 1 });
    const wood = new THREE.MeshStandardMaterial({ color: "#5a3c22", roughness: 0.9 });
    const cloth = new THREE.MeshStandardMaterial({ color: "#8a6a4a", roughness: 1 });
    const cloth2 = new THREE.MeshStandardMaterial({ color: "#6b4a3a", roughness: 1 });
    const straw = new THREE.MeshStandardMaterial({ color: "#c9a24a", roughness: 1 });
    const swaddle = new THREE.MeshStandardMaterial({ color: "#efe6d2", roughness: 0.9, emissive: "#ffe6b0", emissiveIntensity: 0.12 });
    const clay = new THREE.MeshStandardMaterial({ color: "#9a5a32", roughness: 0.9 });
    const night = new THREE.MeshBasicMaterial({ color: "#05070f" });
    return { wall, floor, wood, cloth, cloth2, straw, swaddle, clay, night };
  }, []);
  const Bed: React.FC<{ x: number; y: number; z: number; mat: THREE.Material; rot?: number }> = ({ x, y, z, mat, rot = 0 }) => (
    <group position={[x, y - 0.06, z]} rotation={[0, rot, 0]}>
      <mesh material={mat} rotation={[Math.PI / 2, 0, 0]} scale={[0.8, 0.85, 0.26]}>
        <capsuleGeometry args={[0.5, 0.9, 6, 12]} />
      </mesh>
    </group>
  );
  return (
    <>
      {/* floor, the raised family room, walls, the upper guest room, roof */}
      <mesh material={m.floor} position={[0, -0.1, -0.5]}>
        <boxGeometry args={[10.4, 0.2, 5.4]} />
      </mesh>
      <mesh material={m.wall} position={[2.2, 0.45, -0.6]}>
        <boxGeometry args={[5.6, 0.9, 5]} />
      </mesh>
      <mesh material={m.wall} position={[0, 3.3, -3.2]}>
        <boxGeometry args={[10.8, 6.8, 0.4]} />
      </mesh>
      {[-5.2, 5.2].map((x) => (
        <mesh key={x} material={m.wall} position={[x, 3.3, -0.5]}>
          <boxGeometry args={[0.4, 6.8, 5.4]} />
        </mesh>
      ))}
      <mesh material={m.wall} position={[2, 3.6, -1.7]}>
        <boxGeometry args={[6.4, 0.28, 2.8]} />
      </mesh>
      <mesh material={m.wall} position={[2, 3.82, -0.38]}>
        <boxGeometry args={[6.4, 0.16, 0.14]} />
      </mesh>
      <mesh material={m.wall} position={[0, 6.8, -1.6]}>
        <boxGeometry args={[10.8, 0.3, 3.6]} />
      </mesh>
      {/* a night window in the back wall */}
      <mesh material={m.night} position={[-3.4, 4.6, -2.99]}>
        <planeGeometry args={[0.7, 0.9]} />
      </mesh>
      {/* the stone manger, straw, the swaddled baby */}
      <group position={[-2.5, 0, -1.4]}>
        {[
          [0, 0.15, 0, 1.6, 0.3, 0.75],
          [0, 0.5, 0.33, 1.6, 0.6, 0.12],
          [0, 0.5, -0.33, 1.6, 0.6, 0.12],
          [0.75, 0.5, 0, 0.12, 0.6, 0.75],
          [-0.75, 0.5, 0, 0.12, 0.6, 0.75],
        ].map(([x, y, z, w, h, d], i) => (
          <mesh key={i} material={m.wall} position={[x, y, z]}>
            <boxGeometry args={[w, h, d]} />
          </mesh>
        ))}
        <mesh material={m.straw} position={[0, 0.58, 0]}>
          <boxGeometry args={[1.38, 0.12, 0.55]} />
        </mesh>
        <mesh material={m.swaddle} position={[0, 0.74, 0]} rotation={[0, 0, Math.PI / 2]}>
          <capsuleGeometry args={[0.13, 0.36, 6, 12]} />
        </mesh>
      </group>
      {/* the animals, in the lower part of the house */}
      <group position={[-4.1, 0, -2.0]} rotation={[0, 0.5, 0]} scale={1.05}>
        <Donkey t={t * 0.2} />
      </group>
      <group position={[-1.2, 0, -2.4]} rotation={[0, 2.4, 0]} scale={1.3}>
        <Sheep t={t} seed={3} />
      </group>
      {/* the family room: bedding, a jar, a lamp */}
      <Bed x={1.3} y={1.02} z={-1.6} mat={m.cloth} rot={Math.PI / 2} />
      <Bed x={3.3} y={1.02} z={-1.8} mat={m.cloth2} rot={Math.PI / 2} />
      <mesh material={m.clay} position={[4.4, 1.3, -2.4]}>
        <cylinderGeometry args={[0.22, 0.16, 0.8, 12]} />
      </mesh>
      {/* the guest room, full: bedrolls side by side, a lamp */}
      {[0, 1, 2, 3, 4].map((i) => (
        <Bed key={i} x={-0.2 + i * 1.12} y={3.86} z={-1.75} mat={i % 2 ? m.cloth : m.cloth2} />
      ))}
      <group position={[4.6, 4.1, -2.6]}>
        <Lantern t={t} seed={4} power={10} halo={0.7} />
      </group>
      <group position={[0.4, 1.25, -2.7]}>
        <Lantern t={t} seed={2} power={8} halo={0.6} />
      </group>
      <group position={[-2.0, 1.1, -2.6]}>
        <Lantern t={t} seed={7} power={9} halo={0.6} />
      </group>
    </>
  );
};

export const HouseShot: React.FC = () => {
  const { width, height } = useVideoConfig();
  return (
    <Shot3D
      exposure={1.3}
      filter="contrast(1.05) saturate(0.95)"
      background="#07060a"
      camera={(t, wide) => cam(t, wide)}
      scene={(t) => (
        <>
          <color attach="background" args={["#07060a"]} />
          <Building t={t} />
          <hemisphereLight args={["#8a7058", "#1a120c", 0.75]} />
          <directionalLight position={[-6, 8, 9]} intensity={0.55} color="#c0b0a0" />
        </>
      )}
      overlay={(t, wide) => {
        const c = cam(t, wide);
        const g = toScreen(c, wide, width / height, [2.0, 4.2, -1.75]);
        const mg = toScreen(c, wide, width / height, [-2.5, 0.9, -1.4]);
        return (
          <>
            <PinLabel x={g.x} y={g.y} text="Guest room · full" t={t} at={T_FULL} dy={-50} />
            <PinLabel x={mg.x} y={mg.y} text="The manger" t={t} at={T_MANGER} dy={-70} />
          </>
        );
      }}
    />
  );
};
