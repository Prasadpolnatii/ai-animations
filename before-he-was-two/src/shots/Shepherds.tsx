import React, { useMemo } from "react";
import { Lantern, Person, Sheep, Shot3D, Sky, Terrain, ease, fbm, lerp, rng } from "../three/kit";
import { markOffset } from "../timeline";

// Luke 2:8-9: shepherds with their flock in the fields at night, a small fire; then the sky
// blazes with light. Camera pushes in slowly.
const field = (x: number, z: number) => fbm(x / 90, z / 90, 12, 5) * 26 - 10 + Math.max(0, -z - 60) * 0.08;

const Flock: React.FC<{ t: number }> = ({ t }) => {
  const sheep = useMemo(() => {
    const r = rng(5);
    return Array.from({ length: 46 }, (_, i) => {
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r()) * 16;
      const x = 4 + Math.cos(a) * d * 1.4;
      const z = -40 + Math.sin(a) * d * 0.7;
      return { x, z, rot: r() * Math.PI * 2, seed: i };
    });
  }, []);
  return (
    <>
      {sheep.map((s) => (
        <group key={s.seed} position={[s.x, field(s.x, s.z), s.z]} rotation={[0, s.rot, 0]} scale={1.15}>
          <Sheep t={t} seed={s.seed} />
        </group>
      ))}
    </>
  );
};

export const ShepherdsShot: React.FC = () => {
  const BLAZE = markOffset("b04", "then", 4.5) / 30 + 0.27; // seconds into the shot ("Then the sky blazed")
  return (
    <Shot3D
      exposure={1.2}
      filter="contrast(1.05)"
      camera={(t, wide) => {
        const k = ease(t / 10);
        return { pos: [lerp(-22, -16, k), lerp(9, 11, k), lerp(26, 16, k)], look: [2, wide ? 3 : 6, -44] };
      }}
      scene={(t) => {
        const b = ease((t - BLAZE) / 1.2);
        const glow = (c1: string, c2: string) => (b > 0.01 ? c2 : c1);
        return (
          <>
            <Sky
              top={glow("#040917", "#2a2a3a")}
              horizon={glow("#1b2646", "#4a3d36")}
              bottom="#05070c"
              glowDir={[0.1, 0.9, -0.4]}
              glowColor={b > 0 ? "#fff2c8" : "#3a4c80"}
              glowSize={0.15 + 0.8 * b}
              stars={1 - b}
              twinkleTime={t}
            />
            <fog attach="fog" args={["#111a33", 120, 900]} />
            <Terrain size={900} seg={160} height={field} color={(h, x, z) => {
              const v = 0.8 + 0.4 * fbm(x / 8, z / 8, 2, 3);
              return [0.07 * v, 0.09 * v, 0.08 * v];
            }} />
            <Flock t={t} />
            {/* the fire, and the shepherds standing by it */}
            <group position={[-6, field(-6, -30) + 0.4, -30]}>
              <Lantern t={t} power={260} halo={4} color="#ff8a3d" />
            </group>
            {[
              [-8.2, -31.5, 0],
              [-4.6, -32.4, 1.7],
              [-7.0, -28.4, 3.1],
            ].map(([x, z, s]) => (
              <group key={s} position={[x, field(x, z), z]} scale={1.1}>
                <Person t={t} staff seed={s} />
              </group>
            ))}
            {/* the light from heaven: a great warm wash from above */}
            <hemisphereLight args={["#5d6fa0", "#05060a", 0.35 + 0.5 * b]} />
            <directionalLight position={[0, 300, -80]} intensity={1.3 * b} color="#ffe2a0" />
            <directionalLight position={[-200, 160, -300]} intensity={0.7 * (1 - b)} color="#8fa4d8" />
          </>
        );
      }}
      overlay={(t) => {
        const b = ease((t - BLAZE) / 0.8);
        return <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse 70% 38% at 50% 0%, rgba(255,244,210,0.8), rgba(255,230,170,0.2) 55%, transparent 100%)", opacity: b * (0.7 + 0.1 * Math.sin(t * 3)) }} />;
      }}
    />
  );
};
