import React, { useMemo } from "react";
import * as THREE from "three";
import { useVideoConfig } from "remotion";
import { Lantern, PinLabel, SHOT_LEAD_FRAMES, Shot3D, ease, lerp, rng, stoneTexture, toScreen } from "../three/kit";
import type { Cam } from "../three/kit";
import { markOffset } from "../timeline";

// Matthew 2:11: in a house, the gifts: gold, frankincense, myrrh. Each lights up as it is named.
const at = (word: string, fb: number) => (SHOT_LEAD_FRAMES + markOffset("b09", word, fb)) / 30;
const GOLD_AT: [number, number, number] = [-0.44, 0.6, 0.12];
const FRANK_AT: [number, number, number] = [0, 0.62, -0.12];
const MYRRH_AT: [number, number, number] = [0.44, 0.8, 0.06];
const cam = (t: number, wide: boolean): Cam => {
  const k = ease(t / 10);
  return wide
    ? { pos: [lerp(-0.35, 0.25, k), lerp(1.45, 1.2, k), lerp(2.6, 2.1, k)], look: [0, 0.6, 0] }
    : { pos: [lerp(-0.25, 0.2, k), lerp(1.5, 1.3, k), lerp(3.2, 2.75, k)], look: [0, 0.72, 0] };
};

const Smoke: React.FC<{ t: number }> = ({ t }) => {
  const { mat, seeds } = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d")!;
    const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, "rgba(230,225,215,0.2)");
    grd.addColorStop(1, "rgba(230,225,215,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
    const r = rng(4);
    return {
      mat: new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }),
      seeds: Array.from({ length: 26 }, () => [r(), r(), r()]),
    };
  }, []);
  return (
    <>
      {seeds.map(([a, b, c], i) => {
        const life = (t * 0.22 + a) % 1;
        const x = FRANK_AT[0] + Math.sin(life * 6 + b * 6) * 0.08 * life + (b - 0.5) * 0.05;
        const y = FRANK_AT[1] + 0.05 + life * 0.95;
        const s = 0.08 + life * 0.32;
        return <sprite key={i} material={mat} position={[x, y, FRANK_AT[2] + (c - 0.5) * 0.06]} scale={[s, s, 1]} renderOrder={3} />;
      })}
    </>
  );
};

const Table: React.FC<{ t: number }> = ({ t }) => {
  const m = useMemo(() => {
    const wall = new THREE.MeshStandardMaterial({ map: stoneTexture(6, 95), roughness: 1 });
    const floor = new THREE.MeshStandardMaterial({ map: stoneTexture(13, 90), roughness: 1 });
    const wood = new THREE.MeshStandardMaterial({ color: "#4a2e18", roughness: 0.85 });
    const cloth = new THREE.MeshStandardMaterial({ color: "#4a1312", roughness: 0.95 });
    const gold = new THREE.MeshStandardMaterial({ color: "#f2c14e", metalness: 0.7, roughness: 0.28, emissive: "#5a3a00", emissiveIntensity: 0.4 });
    const bronze = new THREE.MeshStandardMaterial({ color: "#8a5a2a", metalness: 0.6, roughness: 0.4, side: THREE.DoubleSide });
    const resin = new THREE.MeshStandardMaterial({ color: "#e8c46a", roughness: 0.5, emissive: "#6a4a10", emissiveIntensity: 0.3 });
    const alabaster = new THREE.MeshStandardMaterial({ color: "#efe4cf", roughness: 0.55 });
    const bowl = new THREE.LatheGeometry([0, 1, 2, 3, 4, 5, 6].map((i) => new THREE.Vector2(0.02 + Math.sin((i / 6) * Math.PI * 0.5) * 0.2, i * 0.018)), 32);
    const jar = new THREE.LatheGeometry(
      [[0, 0], [0.1, 0], [0.14, 0.06], [0.16, 0.16], [0.12, 0.27], [0.06, 0.32], [0.055, 0.38], [0.08, 0.4], [0.0, 0.41]].map(([x, y]) => new THREE.Vector2(x, y)),
      32,
    );
    const r = rng(2);
    const coins = Array.from({ length: 40 }, (_, i) => (i < 28 ? [GOLD_AT[0] + (r() - 0.5) * 0.24, 0.6 + r() * 0.05, GOLD_AT[2] + (r() - 0.5) * 0.16] : [GOLD_AT[0] + 0.05 + r() * 0.3, 0.43, GOLD_AT[2] + 0.12 + r() * 0.14]));
    return { wall, floor, wood, cloth, gold, bronze, resin, alabaster, bowl, jar, coins };
  }, []);
  const lightUp = (word: string, fb: number) => 1 + 2.2 * ease((t - at(word, fb)) / 0.4);
  return (
    <>
      <mesh material={m.floor} position={[0, -0.05, 0]}>
        <boxGeometry args={[8, 0.1, 6]} />
      </mesh>
      <mesh material={m.wall} position={[0, 1.6, -2.2]}>
        <boxGeometry args={[8, 3.4, 0.3]} />
      </mesh>
      {/* the low table and its cloth */}
      <mesh material={m.wood} position={[0, 0.2, 0]}>
        <boxGeometry args={[2.3, 0.4, 1.0]} />
      </mesh>
      <mesh material={m.cloth} position={[0, 0.41, 0]}>
        <boxGeometry args={[2.4, 0.02, 1.1]} />
      </mesh>
      <mesh material={m.cloth} position={[0, 0.25, 0.55]}>
        <boxGeometry args={[2.4, 0.32, 0.02]} />
      </mesh>
      {/* gold: a small open chest, coins heaped and spilled */}
      <mesh material={m.wood} position={[GOLD_AT[0], 0.52, GOLD_AT[2]]}>
        <boxGeometry args={[0.34, 0.2, 0.24]} />
      </mesh>
      <mesh material={m.wood} position={[GOLD_AT[0], 0.7, GOLD_AT[2] - 0.15]} rotation={[-1.1, 0, 0]}>
        <boxGeometry args={[0.34, 0.025, 0.24]} />
      </mesh>
      {m.coins.map((p, i) => (
        <mesh key={i} material={m.gold} position={p as [number, number, number]} rotation={[0.3 * Math.sin(i), i, 0.2 * Math.cos(i)]}>
          <cylinderGeometry args={[0.035, 0.035, 0.008, 14]} />
        </mesh>
      ))}
      {/* frankincense: resin in a bronze bowl, its smoke rising */}
      <mesh geometry={m.bowl} material={m.bronze} position={[FRANK_AT[0], 0.42, FRANK_AT[2]]} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <mesh key={i} material={m.resin} position={[FRANK_AT[0] + Math.cos(i * 1.1) * 0.07, 0.5, FRANK_AT[2] + Math.sin(i * 1.1) * 0.07]}>
          <sphereGeometry args={[0.03, 8, 6]} />
        </mesh>
      ))}
      <Smoke t={t} />
      {/* myrrh: an alabaster jar */}
      <mesh geometry={m.jar} material={m.alabaster} position={[MYRRH_AT[0], 0.42, MYRRH_AT[2]]} />
      {/* each gift lights up as it is named */}
      <pointLight position={[GOLD_AT[0], 1.2, 0.6]} intensity={0.7 * lightUp("gold", 3.0)} color="#ffd88a" distance={0} decay={2} />
      <pointLight position={[FRANK_AT[0], 1.2, 0.5]} intensity={0.7 * lightUp("frankincense", 3.9)} color="#ffe2b0" distance={0} decay={2} />
      <pointLight position={[MYRRH_AT[0], 1.2, 0.6]} intensity={0.7 * lightUp("myrrh", 5.0)} color="#fff0d8" distance={0} decay={2} />
      <group position={[0.95, 0.75, -0.9]}>
        <Lantern t={t} seed={5} power={3} halo={0.35} />
      </group>
    </>
  );
};

export const GiftsShot: React.FC = () => {
  const { width, height } = useVideoConfig();
  return (
    <Shot3D
      exposure={1.15}
      filter="contrast(1.06) saturate(1.05)"
      background="#060404"
      wideFov={28}
      tallFov={48}
      camera={(t, wide) => cam(t, wide)}
      scene={(t) => (
        <>
          <color attach="background" args={["#060404"]} />
          <Table t={t} />
          <hemisphereLight args={["#4a3a2a", "#0a0604", 0.35]} />
        </>
      )}
      overlay={(t, wide) => {
        const c = cam(t, wide);
        const p = (q: [number, number, number]) => toScreen(c, wide, width / height, q, 28, 48);
        const g = p(GOLD_AT);
        const f = p([FRANK_AT[0], FRANK_AT[1] + 0.05, FRANK_AT[2]]);
        const m = p([MYRRH_AT[0], MYRRH_AT[1] + 0.05, MYRRH_AT[2]]);
        return (
          <>
            <PinLabel x={g.x} y={g.y} text="Gold" t={t} at={at("gold", 3.0)} dy={-90} />
            <PinLabel x={f.x} y={f.y} text="Frankincense" t={t} at={at("frankincense", 3.9)} dy={-150} />
            <PinLabel x={m.x} y={m.y} text="Myrrh" t={t} at={at("myrrh", 5.0)} dy={-90} />
          </>
        );
      }}
    />
  );
};
